const pool = require("../config/db");

// Each helper answers one question: "does this row exist AND belong to my org?"
// The SQL is fixed text on purpose. Only values go through the ? placeholders.
async function userInOrg(userId, organizationId) {
  const [rows] = await pool.query(
    "SELECT id FROM users WHERE id = ? AND organization_id = ?",
    [userId, organizationId],
  );
  return rows.length > 0;
}

async function teamInOrg(teamId, organizationId) {
  const [rows] = await pool.query(
    "SELECT id FROM teams WHERE id = ? AND organization_id = ?",
    [teamId, organizationId],
  );
  return rows.length > 0;
}

async function projectInOrg(projectId, organizationId) {
  const [rows] = await pool.query(
    "SELECT id FROM projects WHERE id = ? AND organization_id = ?",
    [projectId, organizationId],
  );
  return rows.length > 0;
}

module.exports = { userInOrg, teamInOrg, projectInOrg };
