-- ════════════════════════════════════════════════════════════════
--  Initialisation des bases MySQL pour les 3 microservices
-- ════════════════════════════════════════════════════════════════

CREATE DATABASE IF NOT EXISTS item_db
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE DATABASE IF NOT EXISTS matching_db
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE DATABASE IF NOT EXISTS smart_lost_found_notifications
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE DATABASE IF NOT EXISTS messaging_db
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

GRANT ALL PRIVILEGES ON item_db.* TO 'slf_user'@'%';
GRANT ALL PRIVILEGES ON matching_db.* TO 'slf_user'@'%';
GRANT ALL PRIVILEGES ON smart_lost_found_notifications.* TO 'slf_user'@'%';
GRANT ALL PRIVILEGES ON messaging_db.* TO 'slf_user'@'%';

FLUSH PRIVILEGES;
