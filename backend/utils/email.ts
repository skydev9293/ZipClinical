import formData from 'form-data';
import Mailgun from 'mailgun.js';
import { logger } from './logger';
import { 
  generateWelcomeEmail, 
  generateVerificationEmail, 
  generatePasswordResetEmail, 
  generateTeamInvitationEmail,
  EmailTemplateData 
} from './emailTemplates';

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

export const sendVerificationEmail = async(email: string, firstName: string, verificationToken: string) => {
  const verificationUrl = `${process.env.FRONTEND_URL}/verify-email?token=${verificationToken}`;
  
  const templateData: EmailTemplateData = {
    email,
    firstName,
    verificationUrl,
    frontendUrl: process.env.FRONTEND_URL!
  };

  const emailTemplate = generateVerificationEmail(templateData);
  
  const emailData = {
    from: FROM_EMAIL,
    to: email,
    subject: emailTemplate.subject,
    html: emailTemplate.html,
    text: emailTemplate.text
  };

  try {
    await mg.messages.create(DOMAIN, emailData);
    logger.info('Verification email sent successfully', { email });
  } catch (error) {
    logger.error('Failed to send verification email', { error, email });
    throw new Error('Failed to send verification email');
  }
}

export const sendPasswordResetEmail = async (email: string, firstName: string, resetToken: string) => {
  const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;
  
  const templateData: EmailTemplateData = {
    email,
    firstName,
    resetUrl,
    frontendUrl: process.env.FRONTEND_URL!
  };

  const emailTemplate = generatePasswordResetEmail(templateData);
  
  const emailData = {
    from: FROM_EMAIL,
    to: email,
    subject: emailTemplate.subject,
    html: emailTemplate.html,
    text: emailTemplate.text
  };

  try {
    await mg.messages.create(DOMAIN, emailData);
    logger.info('Password reset email sent successfully', { email });
  } catch (error) {
    logger.error('Failed to send password reset email', { error, email });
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
  
  const templateData: EmailTemplateData = {
    email,
    firstName: '', // We don't know the firstName for invitations
    inviterName,
    organizationName,
    invitationUrl,
    frontendUrl: process.env.FRONTEND_URL!
  };

  const emailTemplate = generateTeamInvitationEmail(templateData);
  
  const emailData = {
    from: FROM_EMAIL,
    to: email,
    subject: emailTemplate.subject,
    html: emailTemplate.html,
    text: emailTemplate.text
  };

  try {
    await mg.messages.create(DOMAIN, emailData);
    logger.info('Organization invitation email sent successfully', { email, organizationName });
  } catch (error) {
    logger.error('Failed to send organization invitation email', { error, email });
    throw error;
  }
};

export const emailService = {
  sendWelcomeEmail: async (email: string, firstName: string, companyName?: string): Promise<void> => {
    const templateData: EmailTemplateData = {
      email,
      firstName,
      companyName,
      dashboardUrl: `${process.env.FRONTEND_URL}/dashboard`,
      frontendUrl: process.env.FRONTEND_URL!
    };

    const emailTemplate = generateWelcomeEmail(templateData);
    
    const emailData = {
      from: FROM_EMAIL,
      to: email,
      subject: emailTemplate.subject,
      html: emailTemplate.html,
      text: emailTemplate.text
    };

    try {
      await mg.messages.create(DOMAIN, emailData);
      logger.info('Welcome email sent successfully', { email });
    } catch (error) {
      logger.error('Failed to send welcome email', { error, email });
      throw error;
    }
  }
};