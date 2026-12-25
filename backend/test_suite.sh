#!/usr/bin/env bash
# Comprehensive smoke/regression test for the TaskFlow API.
# Run against a fresh-ish backend at localhost:4000.
set -uo pipefail
BASE="http://localhost:4000"
# Windows-style /tmp path so curl.exe can read upload files under Git Bash (falls back to /tmp on Mac/Linux)
TMPW=$(cygpath -m /tmp 2>/dev/null || echo /tmp)
PASS=0
FAIL=0

check() {
  local desc="$1" expected="$2" actual="$3"
  if [ "$expected" = "$actual" ]; then
    PASS=$((PASS+1))
    echo "  OK   $desc"
  else
    FAIL=$((FAIL+1))
    echo "  FAIL $desc (expected $expected, got $actual)"
  fi
}

jget() { node -pe "JSON.parse(require('fs').readFileSync(0)).$1" 2>/dev/null; }

echo "== 1. Health check =="
CODE=$(curl -s -o /tmp/t.json -w "%{http_code}" "$BASE/api/health")
check "GET /api/health" "200" "$CODE"

echo "== 2. Demo logins =="
for role_email in admin@taskflow.io manager@taskflow.io david@taskflow.io; do
  CODE=$(curl -s -o /tmp/login_$role_email.json -w "%{http_code}" -X POST "$BASE/api/auth/login" \
    -H "Content-Type: application/json" -d "{\"email\":\"$role_email\",\"password\":\"password123\"}")
  check "login $role_email" "200" "$CODE"
done

ADMIN_TOKEN=$(cat /tmp/login_admin@taskflow.io.json | jget token)
MANAGER_TOKEN=$(cat /tmp/login_manager@taskflow.io.json | jget token)
DEV_TOKEN=$(cat /tmp/login_david@taskflow.io.json | jget token)
# Look up real user IDs instead of hardcoding them (depends on the seed, not on a specific database)
ADMIN_ID=$(cat /tmp/login_admin@taskflow.io.json | jget user.id)
DEV_ID=$(cat /tmp/login_david@taskflow.io.json | jget user.id)

echo "== 3. Wrong password rejected =="
CODE=$(curl -s -o /tmp/t.json -w "%{http_code}" -X POST "$BASE/api/auth/login" \
  -H "Content-Type: application/json" -d '{"email":"admin@taskflow.io","password":"wrongpassword"}')
check "wrong password -> 401" "401" "$CODE"

echo "== 4. Registration with minimal fields (no orgName) =="
RAND=$RANDOM
CODE=$(curl -s -o /tmp/reg.json -w "%{http_code}" -X POST "$BASE/api/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"firstName\":\"Test\",\"lastName\":\"User$RAND\",\"email\":\"testuser$RAND@example.com\",\"password\":\"password123\"}")
check "register without organizationName -> 201" "201" "$CODE"
NEWORG_TOKEN=$(cat /tmp/reg.json | jget token)
NEWORG_NAME=$(cat /tmp/reg.json | node -pe "JSON.parse(require('fs').readFileSync(0)).user ? 'has-user' : 'no-user'")
check "register response includes user" "has-user" "$NEWORG_NAME"

echo "== 5. Duplicate email rejected =="
CODE=$(curl -s -o /tmp/t.json -w "%{http_code}" -X POST "$BASE/api/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"firstName\":\"Dup\",\"lastName\":\"User\",\"email\":\"admin@taskflow.io\",\"password\":\"password123\"}")
check "duplicate email -> 409" "409" "$CODE"

echo "== 6. RBAC: developer cannot create project =="
CODE=$(curl -s -o /tmp/t.json -w "%{http_code}" -X POST "$BASE/api/projects" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $DEV_TOKEN" \
  -d '{"name":"Should Fail"}')
check "developer create project -> 403" "403" "$CODE"

echo "== 7. RBAC: manager CAN create project =="
CODE=$(curl -s -o /tmp/proj.json -w "%{http_code}" -X POST "$BASE/api/projects" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $MANAGER_TOKEN" \
  -d '{"name":"QA Test Project"}')
check "manager create project -> 201" "201" "$CODE"
PROJECT_ID=$(cat /tmp/proj.json | jget project.id)
echo "     created project id=$PROJECT_ID"

echo "== 8. RBAC: developer CAN create a task in that project =="
CODE=$(curl -s -o /tmp/task.json -w "%{http_code}" -X POST "$BASE/api/tasks" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $DEV_TOKEN" \
  -d "{\"projectId\":\"$PROJECT_ID\",\"title\":\"QA task 1\"}")
check "developer create task -> 201" "201" "$CODE"
TASK_ID=$(cat /tmp/task.json | jget task.id)
echo "     created task id=$TASK_ID"

echo "== 9. RBAC: developer cannot delete project =="
CODE=$(curl -s -o /tmp/t.json -w "%{http_code}" -X DELETE "$BASE/api/projects/$PROJECT_ID" \
  -H "Authorization: Bearer $DEV_TOKEN")
check "developer delete project -> 403" "403" "$CODE"

echo "== 10. Kanban: move task through all 4 columns =="
for status in TODO IN_PROGRESS REVIEW DONE; do
  CODE=$(curl -s -o /tmp/t.json -w "%{http_code}" -X PATCH "$BASE/api/tasks/$TASK_ID/status" \
    -H "Content-Type: application/json" -H "Authorization: Bearer $DEV_TOKEN" \
    -d "{\"status\":\"$status\",\"position\":0}")
  check "move task to $status" "200" "$CODE"
done

echo "== 11. Invalid status rejected =="
CODE=$(curl -s -o /tmp/t.json -w "%{http_code}" -X PATCH "$BASE/api/tasks/$TASK_ID/status" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $DEV_TOKEN" \
  -d '{"status":"BOGUS"}')
check "invalid status -> 400" "400" "$CODE"

echo "== 12. Comments: create, edit own, delete own =="
CODE=$(curl -s -o /tmp/comment.json -w "%{http_code}" -X POST "$BASE/api/tasks/$TASK_ID/comments" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $DEV_TOKEN" \
  -d '{"content":"first comment"}')
check "create comment -> 201" "201" "$CODE"
COMMENT_ID=$(cat /tmp/comment.json | jget comment.id)

CODE=$(curl -s -o /tmp/t.json -w "%{http_code}" -X PUT "$BASE/api/comments/$COMMENT_ID" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $DEV_TOKEN" \
  -d '{"content":"edited comment"}')
check "edit own comment -> 200" "200" "$CODE"

echo "== 13. Comments: cannot edit someone else's comment =="
CODE=$(curl -s -o /tmp/t.json -w "%{http_code}" -X PUT "$BASE/api/comments/$COMMENT_ID" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $MANAGER_TOKEN" \
  -d '{"content":"hacked"}')
check "edit others comment -> 403" "403" "$CODE"

echo "== 14. Comments: delete own comment =="
CODE=$(curl -s -o /tmp/t.json -w "%{http_code}" -X DELETE "$BASE/api/comments/$COMMENT_ID" \
  -H "Authorization: Bearer $DEV_TOKEN")
check "delete own comment -> 200" "200" "$CODE"

echo "== 15. File upload + download + delete =="
echo "smoke test file contents" > /tmp/smoketest.txt
CODE=$(curl -s -o /tmp/attach.json -w "%{http_code}" -X POST "$BASE/api/tasks/$TASK_ID/attachments" \
  -H "Authorization: Bearer $DEV_TOKEN" -F "file=@$TMPW/smoketest.txt;type=text/plain")
check "upload attachment -> 201" "201" "$CODE"
ATTACHMENT_ID=$(cat /tmp/attach.json | jget attachment.id)

CODE=$(curl -s -o /tmp/downloaded.txt -w "%{http_code}" "$BASE/api/attachments/$ATTACHMENT_ID/download" \
  -H "Authorization: Bearer $DEV_TOKEN")
check "download attachment -> 200" "200" "$CODE"
DIFF=$(diff -q /tmp/smoketest.txt /tmp/downloaded.txt >/dev/null 2>&1 && echo "same" || echo "different")
check "downloaded file matches uploaded" "same" "$DIFF"

CODE=$(curl -s -o /tmp/t.json -w "%{http_code}" -X DELETE "$BASE/api/attachments/$ATTACHMENT_ID" \
  -H "Authorization: Bearer $DEV_TOKEN")
check "delete attachment -> 200" "200" "$CODE"

echo "== 16. Rejected file type =="
echo "fake exe" > /tmp/smoketest.exe
CODE=$(curl -s -o /tmp/t.json -w "%{http_code}" -X POST "$BASE/api/tasks/$TASK_ID/attachments" \
  -H "Authorization: Bearer $DEV_TOKEN" -F "file=@$TMPW/smoketest.exe;type=application/x-msdownload")
check "reject .exe upload -> 400" "400" "$CODE"

echo "== 17. Notifications =="
curl -s -X PUT "$BASE/api/tasks/$TASK_ID" -H "Content-Type: application/json" -H "Authorization: Bearer $MANAGER_TOKEN" \
  -d '{"assigneeId":"7"}' > /dev/null
CODE=$(curl -s -o /tmp/notif.json -w "%{http_code}" "$BASE/api/notifications" -H "Authorization: Bearer $DEV_TOKEN")
check "list notifications -> 200" "200" "$CODE"
UNREAD=$(cat /tmp/notif.json | jget unreadCount)
echo "     unread count: $UNREAD"

echo "== 18. Multi-tenant isolation =="
CODE=$(curl -s -o /tmp/t.json -w "%{http_code}" "$BASE/api/projects/$PROJECT_ID" -H "Authorization: Bearer $NEWORG_TOKEN")
check "other org sees project -> 404" "404" "$CODE"
CODE=$(curl -s -o /tmp/t.json -w "%{http_code}" "$BASE/api/tasks/$TASK_ID" -H "Authorization: Bearer $NEWORG_TOKEN")
check "other org sees task -> 404" "404" "$CODE"

echo "== 19. No token rejected =="
CODE=$(curl -s -o /tmp/t.json -w "%{http_code}" "$BASE/api/dashboard")
check "no token -> 401" "401" "$CODE"

echo "== 20. Malformed token rejected =="
CODE=$(curl -s -o /tmp/t.json -w "%{http_code}" "$BASE/api/dashboard" -H "Authorization: Bearer garbage.token.here")
check "malformed token -> 401" "401" "$CODE"

echo "== 21. Team CRUD + membership =="
CODE=$(curl -s -o /tmp/team.json -w "%{http_code}" -X POST "$BASE/api/teams" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $MANAGER_TOKEN" -d '{"name":"QA Team"}')
check "create team -> 201" "201" "$CODE"
TEAM_ID=$(cat /tmp/team.json | jget team.id)

CODE=$(curl -s -o /tmp/t.json -w "%{http_code}" -X POST "$BASE/api/teams/$TEAM_ID/members" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $MANAGER_TOKEN" -d "{\"userId\":\"$DEV_ID\"}")
check "add team member -> 201" "201" "$CODE"

CODE=$(curl -s -o /tmp/t.json -w "%{http_code}" -X DELETE "$BASE/api/teams/$TEAM_ID" -H "Authorization: Bearer $MANAGER_TOKEN")
check "delete team -> 200" "200" "$CODE"

echo "== 22. Organization admin actions =="
CODE=$(curl -s -o /tmp/t.json -w "%{http_code}" -X PUT "$BASE/api/organization/users/$DEV_ID/role" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $ADMIN_TOKEN" -d '{"role":"MANAGER"}')
check "admin changes role -> 200" "200" "$CODE"
# revert
curl -s -X PUT "$BASE/api/organization/users/$DEV_ID/role" -H "Content-Type: application/json" -H "Authorization: Bearer $ADMIN_TOKEN" -d '{"role":"DEVELOPER"}' > /dev/null

CODE=$(curl -s -o /tmp/t.json -w "%{http_code}" -X PUT "$BASE/api/organization/users/$DEV_ID/role" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $DEV_TOKEN" -d '{"role":"ADMIN"}')
check "non-admin changes role -> 403" "403" "$CODE"

echo "== 23. Admin cannot remove self =="
CODE=$(curl -s -o /tmp/t.json -w "%{http_code}" -X DELETE "$BASE/api/organization/users/$ADMIN_ID" -H "Authorization: Bearer $ADMIN_TOKEN")
check "admin removes self -> 400" "400" "$CODE"

echo "== 24. Dashboard + activity feed =="
CODE=$(curl -s -o /tmp/t.json -w "%{http_code}" "$BASE/api/dashboard" -H "Authorization: Bearer $ADMIN_TOKEN")
check "GET dashboard -> 200" "200" "$CODE"
CODE=$(curl -s -o /tmp/t.json -w "%{http_code}" "$BASE/api/activity" -H "Authorization: Bearer $ADMIN_TOKEN")
check "GET activity -> 200" "200" "$CODE"

echo "== 25. Cross-org isolation: every ID in the request must belong to the caller's org =="
# Org A = seeded workspace. Org B = the throwaway org registered in section 4 (NEWORG_TOKEN is its ADMIN).
A_USER_ID=$(cat /tmp/login_david@taskflow.io.json | jget user.id)
B_USER_ID=$(cat /tmp/reg.json | jget user.id)

# Org A: a team and a project, with David (org A) as a legitimate member
curl -s -o /tmp/a_team.json -X POST "$BASE/api/teams" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $MANAGER_TOKEN" -d '{"name":"Org A Team"}'
A_TEAM_ID=$(cat /tmp/a_team.json | jget team.id)
curl -s -o /dev/null -X POST "$BASE/api/teams/$A_TEAM_ID/members" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $MANAGER_TOKEN" -d "{\"userId\":\"$A_USER_ID\"}"
curl -s -o /dev/null -X POST "$BASE/api/projects/$PROJECT_ID/members" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $MANAGER_TOKEN" -d "{\"userId\":\"$A_USER_ID\"}"

# Org B: its own team, project and task
curl -s -o /tmp/b_team.json -X POST "$BASE/api/teams" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $NEWORG_TOKEN" -d '{"name":"Org B Team"}'
B_TEAM_ID=$(cat /tmp/b_team.json | jget team.id)
curl -s -o /tmp/b_proj.json -X POST "$BASE/api/projects" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $NEWORG_TOKEN" -d '{"name":"Org B Project"}'
B_PROJ_ID=$(cat /tmp/b_proj.json | jget project.id)
curl -s -o /tmp/b_task.json -X POST "$BASE/api/tasks" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $NEWORG_TOKEN" -d "{\"projectId\":\"$B_PROJ_ID\",\"title\":\"Org B task\"}"
B_TASK_ID=$(cat /tmp/b_task.json | jget task.id)

# Notifications David had before org B tries anything
NOTIFS_BEFORE=$(curl -s "$BASE/api/notifications" -H "Authorization: Bearer $DEV_TOKEN" | jget notifications.length)

echo "-- teams --"
CODE=$(curl -s -o /tmp/t.json -w "%{http_code}" -X POST "$BASE/api/teams/$B_TEAM_ID/members" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $NEWORG_TOKEN" -d "{\"userId\":\"$A_USER_ID\"}")
check "org B adds org A's user to its own team -> 404" "404" "$CODE"
CODE=$(curl -s -o /tmp/t.json -w "%{http_code}" -X POST "$BASE/api/teams/$A_TEAM_ID/members" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $NEWORG_TOKEN" -d "{\"userId\":\"$B_USER_ID\"}")
check "org B adds its user to org A's team -> 404" "404" "$CODE"
CODE=$(curl -s -o /tmp/t.json -w "%{http_code}" -X DELETE "$BASE/api/teams/$A_TEAM_ID/members/$A_USER_ID" \
  -H "Authorization: Bearer $NEWORG_TOKEN")
check "org B removes member from org A's team -> 404" "404" "$CODE"

echo "-- projects --"
CODE=$(curl -s -o /tmp/t.json -w "%{http_code}" -X POST "$BASE/api/projects/$B_PROJ_ID/members" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $NEWORG_TOKEN" -d "{\"userId\":\"$A_USER_ID\"}")
check "org B adds org A's user to its own project -> 404" "404" "$CODE"
CODE=$(curl -s -o /tmp/t.json -w "%{http_code}" -X POST "$BASE/api/projects/$PROJECT_ID/members" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $NEWORG_TOKEN" -d "{\"userId\":\"$B_USER_ID\"}")
check "org B adds its user to org A's project -> 404" "404" "$CODE"
CODE=$(curl -s -o /tmp/t.json -w "%{http_code}" -X DELETE "$BASE/api/projects/$PROJECT_ID/members/$A_USER_ID" \
  -H "Authorization: Bearer $NEWORG_TOKEN")
check "org B removes member from org A's project -> 404" "404" "$CODE"
CODE=$(curl -s -o /tmp/t.json -w "%{http_code}" -X POST "$BASE/api/projects" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $NEWORG_TOKEN" \
  -d "{\"name\":\"Uses A team\",\"teamId\":\"$A_TEAM_ID\"}")
check "org B creates project linked to org A's team -> 404" "404" "$CODE"

echo "-- tasks and notifications --"
CODE=$(curl -s -o /tmp/leak.json -w "%{http_code}" -X POST "$BASE/api/tasks" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $NEWORG_TOKEN" \
  -d "{\"projectId\":\"$B_PROJ_ID\",\"title\":\"Assign across orgs\",\"assigneeId\":\"$A_USER_ID\"}")
check "org B creates task assigned to org A's user -> 404" "404" "$CODE"
LEAK=$(grep -c "david@taskflow.io" /tmp/leak.json)
check "response does not leak org A user's email" "0" "$LEAK"
CODE=$(curl -s -o /tmp/leak2.json -w "%{http_code}" -X PUT "$BASE/api/tasks/$B_TASK_ID" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $NEWORG_TOKEN" \
  -d "{\"assigneeId\":\"$A_USER_ID\"}")
check "org B reassigns its task to org A's user -> 404" "404" "$CODE"
LEAK=$(grep -c "david@taskflow.io" /tmp/leak2.json)
check "reassign response does not leak org A user's email" "0" "$LEAK"
NOTIFS_AFTER=$(curl -s "$BASE/api/notifications" -H "Authorization: Bearer $DEV_TOKEN" | jget notifications.length)
check "org A user received no notification from org B" "$NOTIFS_BEFORE" "$NOTIFS_AFTER"

echo "== 25b. Challenge 3: uploads must not be able to run code in the browser =="
echo '<script>alert(1)</script>' > /tmp/evil.html
cp /tmp/evil.html /tmp/evil_upper.HTML
cp /tmp/evil.html /tmp/evil.svg

# Remove an upload again if the (buggy) server accepted it
drop_upload() {
  local ID
  ID=$(cat /tmp/up.json 2>/dev/null | jget attachment.id 2>/dev/null)
  if [ -n "$ID" ] && [ "$ID" != "undefined" ]; then
    curl -s -o /dev/null -X DELETE "$BASE/api/attachments/$ID" -H "Authorization: Bearer $DEV_TOKEN"
  fi
}

# The attacker controls the filename AND the Content-Type, so they can disagree
CODE=$(curl -s -o /tmp/up.json -w "%{http_code}" -X POST "$BASE/api/tasks/$TASK_ID/attachments" \
  -H "Authorization: Bearer $DEV_TOKEN" -F "file=@$TMPW/evil.html;type=text/plain")
check ".html file claiming to be text/plain -> 400" "400" "$CODE"; drop_upload

CODE=$(curl -s -o /tmp/up.json -w "%{http_code}" -X POST "$BASE/api/tasks/$TASK_ID/attachments" \
  -H "Authorization: Bearer $DEV_TOKEN" -F "file=@$TMPW/evil_upper.HTML;type=text/plain")
check ".HTML (uppercase) claiming to be text/plain -> 400" "400" "$CODE"; drop_upload

CODE=$(curl -s -o /tmp/up.json -w "%{http_code}" -X POST "$BASE/api/tasks/$TASK_ID/attachments" \
  -H "Authorization: Bearer $DEV_TOKEN" -F "file=@$TMPW/evil.svg;type=image/png")
check ".svg claiming to be image/png -> 400" "400" "$CODE"; drop_upload

# A normal upload must still work, be stored with an extension WE chose, and be served safely
CODE=$(curl -s -o /tmp/up.json -w "%{http_code}" -X POST "$BASE/api/tasks/$TASK_ID/attachments" \
  -H "Authorization: Bearer $DEV_TOKEN" -F "file=@$TMPW/smoketest.txt;type=text/plain")
check "normal .txt upload still works -> 201" "201" "$CODE"
STORED=$(cat /tmp/up.json | jget attachment.stored_filename)
ATT_ID=$(cat /tmp/up.json | jget attachment.id)

curl -s -D /tmp/h_download.txt -o /dev/null "$BASE/api/attachments/$ATT_ID/download" -H "Authorization: Bearer $DEV_TOKEN"
NOSNIFF=$(grep -i '^x-content-type-options:' /tmp/h_download.txt | tr -d '\r' | awk '{print tolower($2)}')
check "download route sends X-Content-Type-Options: nosniff" "nosniff" "$NOSNIFF"

CODE=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/uploads/$STORED")
check "Challenge 4: direct /uploads URL is not served (404)" "404" "$CODE"
CODE=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/api/attachments/$ATT_ID/download")
check "Challenge 4: download without a token -> 401" "401" "$CODE"
CODE=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/api/attachments/$ATT_ID/download" -H "Authorization: Bearer $NEWORG_TOKEN")
check "Challenge 4: download from another org -> 404" "404" "$CODE"

curl -s -o /dev/null -X DELETE "$BASE/api/attachments/$ATT_ID" -H "Authorization: Bearer $DEV_TOKEN"

echo "== 25d. Challenge 6: Kanban order sticks and positions stay clean =="
mk() { curl -s -X POST "$BASE/api/tasks" -H "Content-Type: application/json" -H "Authorization: Bearer $DEV_TOKEN" \
  -d "{\"projectId\":\"$PROJECT_ID\",\"title\":\"$1\"}" | jget task.id; }
mv_task() { curl -s -o /dev/null -X PATCH "$BASE/api/tasks/$1/status" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $DEV_TOKEN" -d "{\"status\":\"$2\",\"position\":$3}"; }
board() { curl -s "$BASE/api/tasks/board?projectId=$PROJECT_ID" -H "Authorization: Bearer $DEV_TOKEN" | jget "board.$1.map(t=>t.$2).join(',')"; }
K_A=$(mk K-A); K_B=$(mk K-B); K_C=$(mk K-C)

mv_task $K_C TODO 0
check "drag a card to the top of its own column" "K-C,K-A,K-B" "$(board TODO title)"
check "positions are renumbered 0,1,2 with no ties" "0,1,2" "$(board TODO position)"

mv_task $K_B DONE 0
check "drop a card at the top of another column" "K-B,QA task 1" "$(board DONE title)"
check "destination column positions renumbered 0,1" "0,1" "$(board DONE position)"

echo "== 25e. Challenge 5: removing a user deactivates them and keeps their work =="
TMP_EMAIL="qa.removed.$RANDOM@example.com"
curl -s -o /tmp/tmpuser.json -X POST "$BASE/api/organization/users" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d "{\"firstName\":\"QA\",\"lastName\":\"Removed\",\"email\":\"$TMP_EMAIL\",\"password\":\"password123\",\"role\":\"MANAGER\"}"
TMP_ID=$(cat /tmp/tmpuser.json | jget user.id)
curl -s -o /tmp/tmplogin.json -X POST "$BASE/api/auth/login" -H "Content-Type: application/json" \
  -d "{\"email\":\"$TMP_EMAIL\",\"password\":\"password123\"}"
TMP_TOKEN=$(cat /tmp/tmplogin.json | jget token)
curl -s -o /tmp/tmpproj.json -X POST "$BASE/api/projects" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TMP_TOKEN" -d '{"name":"QA Removed User Project"}'
TMP_PROJECT=$(cat /tmp/tmpproj.json | jget project.id)

CODE=$(curl -s -o /dev/null -w "%{http_code}" -X DELETE "$BASE/api/organization/users/$TMP_ID" -H "Authorization: Bearer $ADMIN_TOKEN")
check "admin removes a user -> 200" "200" "$CODE"

CODE=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/api/auth/login" -H "Content-Type: application/json" \
  -d "{\"email\":\"$TMP_EMAIL\",\"password\":\"password123\"}")
check "removed user can no longer log in -> 401" "401" "$CODE"

CODE=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/api/projects" -H "Authorization: Bearer $TMP_TOKEN")
check "removed user's old token is rejected -> 401" "401" "$CODE"

HIDDEN=$(curl -s "$BASE/api/organization/users" -H "Authorization: Bearer $ADMIN_TOKEN" | jget "users.some(u => u.id == $TMP_ID)")
check "removed user is hidden from the users list" "false" "$HIDDEN"

CODE=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/api/projects/$TMP_PROJECT" -H "Authorization: Bearer $ADMIN_TOKEN")
check "the removed user's project is kept -> 200" "200" "$CODE"

CODE=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/api/auth/register" -H "Content-Type: application/json" \
  -d "{\"firstName\":\"Re\",\"lastName\":\"Use\",\"email\":\"$TMP_EMAIL\",\"password\":\"password123\"}")
check "removed user's email cannot be registered again -> 409" "409" "$CODE"

curl -s -o /dev/null -X DELETE "$BASE/api/projects/$TMP_PROJECT" -H "Authorization: Bearer $ADMIN_TOKEN"

echo "== 26. Cleanup: delete QA task and project =="
CODE=$(curl -s -o /tmp/t.json -w "%{http_code}" -X DELETE "$BASE/api/tasks/$TASK_ID" -H "Authorization: Bearer $MANAGER_TOKEN")
check "delete task -> 200" "200" "$CODE"
CODE=$(curl -s -o /tmp/t.json -w "%{http_code}" -X DELETE "$BASE/api/projects/$PROJECT_ID" -H "Authorization: Bearer $MANAGER_TOKEN")
check "delete project -> 200" "200" "$CODE"

echo ""
echo "=================================="
echo "RESULTS: $PASS passed, $FAIL failed"
echo "=================================="
exit $FAIL