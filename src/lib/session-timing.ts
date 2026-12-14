/** Session / idle timing shared by auth API and client idle watcher. */

export const IDLE_TIMEOUT_MS = 5 * 60 * 60 * 1000; // 5 hours
export const IDLE_TIMEOUT_HOURS = 5;

/** Cookie + JWT length when "Remember me" is unchecked */
export const SESSION_DAYS_DEFAULT = 1;

/** Cookie + JWT length when "Remember me" is checked */
export const SESSION_DAYS_REMEMBER = 30;

export const REMEMBER_EMAIL_KEY = "gassy_remember_email";
export const REMEMBER_FLAG_KEY = "gassy_remember_me";
export const LAST_ACTIVITY_KEY = "gassy_last_activity";
