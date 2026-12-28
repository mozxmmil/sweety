-- Runs once on an empty PostgreSQL volume. The API never receives the admin password.
\getenv app_password APP_PASSWORD
CREATE ROLE sweety LOGIN PASSWORD :'app_password';
CREATE SCHEMA AUTHORIZATION sweety;
ALTER ROLE sweety IN DATABASE sweety SET search_path TO sweety;
