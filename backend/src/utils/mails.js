import Mailgen from "mailgen";
import nodemailer from "nodemailer";

const sendEmail = async (options) => {
  const mailGenerator = new Mailgen({
    theme: "default",
    product: {
      name: "ProductCamp",
      link: "http://productcamplink.com",
    },
  });

  const emailTextual = mailGenerator.generatePlaintext(options.mailgenContent);
  const emailHtml = mailGenerator.generate(options.mailgenContent);

  const transporter = nodemailer.createTransport({
    host: process.env.NODEMAILER_SMTP_HOST,
    port: process.env.NODEMAILER_SMTP_PORT,
    auth: {
      user: process.env.NODEMAILER_SMTP_USER,
      pass: process.env.NODEMAILER_SMTP_PASS,
    },
  });

  const mail = {
    from: "mail.taskmanager@example.com",
    to: options.email,
    subject: options.subject,
    text: emailTextual,
    html: emailHtml,
  };

  try {
    await transporter.sendMail(mail);
  } catch (error) {
    console.error(
      "Email service failed silently. Make sure that you have provided your MAILTRAP credentials in the .env file",
    );
    console.error("Error: ", error);
  }
};

const mailgenContent = ({
  name,
  intro,
  instructions,
  buttonText,
  buttonColor,
  link,
}) => ({
  body: {
    name,
    intro,
    action: {
      instructions,
      button: {
        color: buttonColor,
        text: buttonText,
        link,
      },
    },
    outro:
      "Need help, or have questions? Just reply to this email, we'd love to help.",
  },
});

const emailVerificationMailgenContent = (username, verificationUrl) =>
  mailgenContent({
    name: username,
    intro: "Welcome to our App! We're excited to have you on board.",
    instructions: "To verify your email please click on the following button",
    buttonColor: "#22BC66",
    buttonText: "Verify your email",
    link: verificationUrl,
  });

const forgotPasswordMailgenContent = (username, passwordResetUrl) =>
  mailgenContent({
    name: username,
    intro: "We got a request to reset the password of your account",
    instructions: "To reset password click on the following button or link",
    buttonColor: "#22BC66",
    buttonText: "Reset password",
    link: passwordResetUrl,
  });

export {
  emailVerificationMailgenContent,
  forgotPasswordMailgenContent,
  sendEmail,
};
