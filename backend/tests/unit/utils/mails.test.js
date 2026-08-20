import { beforeEach, describe, expect, it, vi } from "vitest";

const sendMail = vi.fn();

vi.mock("nodemailer", () => ({
  default: {
    createTransport: vi.fn(() => ({ sendMail })),
  },
}));

const nodemailer = (await import("nodemailer")).default;
const {
  emailVerificationMailgenContent,
  forgotPasswordMailgenContent,
  sendEmail,
} = await import("../../../src/utils/mails.js");

describe("mailgen content builders", () => {
  it("builds an email verification body pointing at the verification url", () => {
    const content = emailVerificationMailgenContent(
      "anoop",
      "http://localhost:8000/verify/abc",
    );

    expect(content.body.name).toBe("anoop");
    expect(content.body.action.button.link).toBe(
      "http://localhost:8000/verify/abc",
    );
    expect(content.body.action.button.text).toBe("Verify your email");
  });

  it("builds a forgot password body pointing at the reset url", () => {
    const content = forgotPasswordMailgenContent(
      "anoop",
      "http://localhost:5173/reset-password/abc",
    );

    expect(content.body.name).toBe("anoop");
    expect(content.body.intro).toContain("reset the password");
    expect(content.body.action.button.link).toBe(
      "http://localhost:5173/reset-password/abc",
    );
  });
});

describe("sendEmail", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("builds the transporter from the SMTP env vars and sends both text and html", async () => {
    await sendEmail({
      email: "user@example.com",
      subject: "Please verify your mail",
      mailgenContent: emailVerificationMailgenContent("anoop", "http://link"),
    });

    expect(nodemailer.createTransport).toHaveBeenCalledWith({
      host: process.env.NODEMAILER_SMTP_HOST,
      port: process.env.NODEMAILER_SMTP_PORT,
      auth: {
        user: process.env.NODEMAILER_SMTP_USER,
        pass: process.env.NODEMAILER_SMTP_PASS,
      },
    });

    const mail = sendMail.mock.calls[0][0];
    expect(mail.to).toBe("user@example.com");
    expect(mail.subject).toBe("Please verify your mail");
    expect(mail.html).toContain("http://link");
    expect(mail.text).toContain("anoop");
  });

  it("swallows transport errors so requests are not failed by mail issues", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    sendMail.mockRejectedValueOnce(new Error("SMTP down"));

    await expect(
      sendEmail({
        email: "user@example.com",
        subject: "Password reset request",
        mailgenContent: forgotPasswordMailgenContent("anoop", "http://link"),
      }),
    ).resolves.toBeUndefined();

    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });
});
