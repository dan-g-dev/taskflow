-- Run once on an existing database (fresh databases get this from schema.sql).
ALTER TABLE users ADD COLUMN deleted_at DATETIME NULL;

-- Stop a hard delete of a user from wiping out the projects, tasks and teams they created.
ALTER TABLE projects DROP FOREIGN KEY projects_ibfk_3;
ALTER TABLE projects ADD CONSTRAINT projects_ibfk_3 FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT;
ALTER TABLE tasks DROP FOREIGN KEY tasks_ibfk_3;
ALTER TABLE tasks ADD CONSTRAINT tasks_ibfk_3 FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT;
ALTER TABLE teams DROP FOREIGN KEY teams_ibfk_2;
ALTER TABLE teams ADD CONSTRAINT teams_ibfk_2 FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT;
