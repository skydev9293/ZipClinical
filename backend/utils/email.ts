import formData from 'form-data';
import Mailgun from 'mailgun.js';
import { logger } from './logger';

if (!process.env.MAILGUN_API_KEY) throw new Error('MAILGUN_API_KEY is required');
if (!process.env.MAILGUN_DOMAIN) throw new Error('MAILGUN_DOMAIN is required');
if (!process.env.FRONTEND_URL) throw new Error('FRONTEND_URL is required');

const mailgun = new Mailgun(formData);
const mg = mailgun.client({
  username: 'api',
  key: process.env.MAILGUN_API_KEY,
});

const DOMAIN = process.env.MAILGUN_DOMAIN;
const FROM_EMAIL = process.env.FROM_EMAIL || `noreply@${DOMAIN}`;

export const sendVerificationEmail = async(email, firstName, verificationToken) => {
  const verificationUrl = `${process.env.FRONTEND_URL}/verify-email?token=${verificationToken}`;
  
  const emailData = {
    from: FROM_EMAIL,
    to: email,
    subject: 'Verify Your Email Address',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Welcome ${firstName}!</h2>
        <p>Thank you for signing up. Please verify your email address by clicking the button below:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${verificationUrl}" 
             style="background-color: #007bff; color: white; padding: 12px 24px; 
                    text-decoration: none; border-radius: 5px; display: inline-block;">
            Verify Email Address
          </a>
        </div>
        <p>If the button doesn't work, copy and paste this link into your browser:</p>
        <p><a href="${verificationUrl}">${verificationUrl}</a></p>
        <p>This link will expire in 24 hours.</p>
        <hr>
        <p style="color: #666; font-size: 12px;">
          If you didn't create an account, please ignore this email.
        </p>
      </div>
    `
  };

  try {
    await mg.messages.create(DOMAIN, emailData);
    console.log('Verification email sent successfully');
  } catch (error) {
    console.error('Failed to send verification email:', error);
    throw new Error('Failed to send verification email');
  }
}

export const sendPasswordResetEmail = async (email, firstName, resetToken) => {
  const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;
  
  const emailData = {
    from: FROM_EMAIL,
    to: email,
    subject: 'Reset Your Password',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Password Reset Request</h2>
        <p>Hi ${firstName},</p>
        <p>We received a request to reset your password. Click the button below to reset it:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetUrl}" 
             style="background-color: #dc3545; color: white; padding: 12px 24px; 
                    text-decoration: none; border-radius: 5px; display: inline-block;">
            Reset Password
          </a>
        </div>
        <p>If the button doesn't work, copy and paste this link into your browser:</p>
        <p><a href="${resetUrl}">${resetUrl}</a></p>
        <p>This link will expire in 1 hour.</p>
        <hr>
        <p style="color: #666; font-size: 12px;">
          If you didn't request a password reset, please ignore this email.
        </p>
      </div>
    `
  };

  try {
    await mg.messages.create(DOMAIN, emailData);
    console.log('Password reset email sent successfully');
  } catch (error) {
    console.error('Failed to send password reset email:', error);
    throw new Error('Failed to send password reset email');
  }
}

export const sendTeamInvitationEmail = async (
  email: string,
  inviterName: string,
  organizationName: string,
  token: string,
  organizationId: string
): Promise<void> => {
  const invitationUrl = `${process.env.FRONTEND_URL}/accept-invitation?token=${token}&organizationId=${organizationId}`;
  
  const emailData = {
    from: FROM_EMAIL,
    to: email,
    subject: `You're invited to join ${organizationName}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Organization Invitation</h2>
        <p>Hi there!</p>
        <p>${inviterName} has invited you to join <strong>${organizationName}</strong> on our platform.</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${invitationUrl}" 
             style="background-color: #28a745; color: white; padding: 12px 24px; 
                    text-decoration: none; border-radius: 5px; display: inline-block;">
            Accept Invitation
          </a>
        </div>
        <p>If the button doesn't work, copy and paste this link into your browser:</p>
        <p><a href="${invitationUrl}">${invitationUrl}</a></p>
        <p>This invitation will expire in 7 days.</p>
        <hr>
        <p style="color: #666; font-size: 12px;">
          If you don't want to join this organization, please ignore this email.
        </p>
      </div>
    `
  };

  try {
    await mg.messages.create(DOMAIN, emailData);
    logger.info('Organization invitation email sent successfully');
  } catch (error) {
    logger.error('Failed to send organization invitation email', { error });
    throw error;
  }
};

export const emailService = {
  sendWelcomeEmail: async (email: string, firstName: string, companyName: string): Promise<void> => {
    const emailData = {
      from: FROM_EMAIL,
      to: email,
      subject: `Welcome to ${companyName}!`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Welcome to the team, ${firstName}!</h2>
          <p>Your account has been successfully created and you're now part of <strong>${companyName}</strong>.</p>
          <p>You can now access your dashboard and start collaborating with your team.</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${process.env.FRONTEND_URL}/dashboard" 
               style="background-color: #007bff; color: white; padding: 12px 24px; 
                      text-decoration: none; border-radius: 5px; display: inline-block;">
              Go to Dashboard
            </a>
          </div>
        </div>
      `
    };

    try {
      await mg.messages.create(DOMAIN, emailData);
      logger.info('Welcome email sent successfully');
    } catch (error) {
      logger.error('Failed to send welcome email', { error });
      throw error;
    }
  }
};