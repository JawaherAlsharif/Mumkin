-- Counts sign-in and password-reset codes per account, so that a code cannot be guessed.
CREATE TABLE IF NOT EXISTS auth_code_limit (
  M_ID INT NOT NULL,
  action VARCHAR(20) NOT NULL,
  total INT NOT NULL DEFAULT 0,
  started_at DATETIME NOT NULL,
  PRIMARY KEY (M_ID, action),
  CONSTRAINT fk_auth_code_limit_member FOREIGN KEY (M_ID) REFERENCES member (M_ID) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
