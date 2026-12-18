export interface SmtpEmailConfig {
  host: string;
  port: number;
  secure: boolean;

  user?: string;
  password?: string;

  fromEmail: string;
  fromName: string;
}

export function loadSmtpEmailConfig(): SmtpEmailConfig | null {
  const host = process.env.SMTP_HOST?.trim();
  const portValue = process.env.SMTP_PORT?.trim();
  const fromEmail = process.env.SMTP_FROM_EMAIL?.trim();

  const user = process.env.SMTP_USER?.trim();
  const password = process.env.SMTP_PASSWORD;

  const fromName = process.env.SMTP_FROM_NAME?.trim() || "Arta Engineering";

  const hasAnyConfiguration = [
    host,
    portValue,
    fromEmail,
    user,
    password,
    process.env.SMTP_SECURE,
  ].some((value) => value !== undefined && value.trim() !== "");

  // SMTP is not configured.
  if (!hasAnyConfiguration) {
    return null;
  }

  // Required Configuration
  if (!host || !portValue || !fromEmail) {
    throw new Error(
      "Incomplete SMTP configuration. Check SMTP_HOST, SMTP_PORT and SMTP_FROM_EMAIL.",
    );
  }

  // Validate SMTP Port
  const port = Number(portValue);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("Invalid SMTP_PORT configuration.");
  }

  // Validate SMTP Secure Setting
  const secureValue = process.env.SMTP_SECURE?.trim().toLowerCase();

  let secure: boolean;

  if (secureValue === undefined || secureValue === "") {
    secure = port === 465;
  } else if (secureValue === "true") {
    secure = true;
  } else if (secureValue === "false") {
    secure = false;
  } else {
    throw new Error("SMTP_SECURE must be either true or false.");
  }

  // SMTP Authentication
  if (Boolean(user) !== Boolean(password)) {
    throw new Error("SMTP_USER and SMTP_PASSWORD must be configured together.");
  }

  return {
    host,
    port,
    secure,
    ...(user && password ? { user, password } : {}),
    fromEmail,
    fromName,
  };
}
