import asyncHandler from "express-async-handler";
import { sendInvoiceEmail, sendEmail } from "../utils/emailService.js";
import { Request, Response } from "express";
import { AuthRequest } from "../types/express.js";

// @desc    Send invoice email
// @route   POST /api/email/invoice
// @access  Private/Admin
export const sendInvoice = asyncHandler(async (req: Request, res: Response) => {
  const { to, subject, message, invoiceHtml, invoiceNumber } = req.body;

  if (!to || !subject || !message || !invoiceHtml) {
    res.status(400);
    throw new Error(
      "Missing required fields: to, subject, message, invoiceHtml",
    );
  }

  try {
    const result = await sendInvoiceEmail({
      to,
      subject,
      message,
      invoiceHtml,
      invoiceNumber,
    });

    res.status(200).json({
      success: true,
      message: "Invoice email sent successfully",
      messageId: result.messageId,
    });
  } catch (error: any) {
    res.status(500);
    throw new Error(error.message || "Failed to send invoice email");
  }
});

// @desc    Send general email
// @route   POST /api/email/send
// @access  Private/Admin
export const sendGeneralEmail = asyncHandler(
  async (req: Request, res: Response) => {
    const { to, subject, message, html } = req.body;

    if (!to || !subject || !message) {
      res.status(400);
      throw new Error("Missing required fields: to, subject, message");
    }

    try {
      const result = await sendEmail({
        to,
        subject,
        message,
        html,
      });

      res.status(200).json({
        success: true,
        message: "Email sent successfully",
        messageId: result.messageId,
      });
    } catch (error: any) {
      res.status(500);
      throw new Error(error.message || "Failed to send email");
    }
  },
);

// @desc    Test email configuration
// @route   GET /api/email/test
// @access  Private/Admin
export const testEmailConfig = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const testEmail = req.user?.email || "";

    try {
      const result = await sendEmail({
        to: testEmail,
        subject: "Babymart - Email Configuration Test",
        message:
          "This is a test email to verify your email configuration is working correctly.",
      });

      res.status(200).json({
        success: true,
        message: "Test email sent successfully",
        messageId: result.messageId,
        sentTo: testEmail,
      });
    } catch (error: unknown) {
      res.status(500);
      throw new Error(
        (error as Error).message || "Email configuration test failed",
      );
    }
  },
);
