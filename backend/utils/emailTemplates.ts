export interface EmailTemplateData {
  email: string;
  firstName: string;
  lastName?: string;
  companyName?: string;
  verificationUrl?: string;
  resetUrl?: string;
  dashboardUrl?: string;
  invitationUrl?: string;
  inviterName?: string;
  organizationName?: string;
  supportEmail?: string;
  frontendUrl?: string;
}

export interface EmailTemplate {
  subject: string;
  html: string;
  text?: string;
}

const getBaseStyles = (): string => `
<style>
  .email-container {
    max-width: 600px;
    margin: 0 auto;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
    line-height: 1.6;
    color: #333;
    background-color: #f8fafc;
  }
  .email-header {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    padding: 40px 30px;
    text-align: center;
    border-radius: 12px 12px 0 0;
  }
  .email-body {
    background: white;
    padding: 40px 30px;
    border-radius: 0 0 12px 12px;
    box-shadow: 0 4px 20px rgba(0,0,0,0.08);
  }
  .cta-button {
    display: inline-block;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white !important;
    padding: 16px 32px;
    text-decoration: none;
    border-radius: 30px;
    margin: 25px 0;
    font-weight: 600;
    font-size: 16px;
    transition: all 0.3s ease;
    box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
  }
  .cta-button:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(102, 126, 234, 0.6);
  }
  .feature-list {
    list-style: none;
    padding: 0;
    margin: 20px 0;
  }
  .feature-list li {
    padding: 15px 0;
    border-bottom: 1px solid #e2e8f0;
    font-size: 15px;
  }
  .feature-list li:last-child {
    border-bottom: none;
  }
  .footer {
    text-align: center;
    padding: 30px 20px;
    color: #64748b;
    font-size: 14px;
    background-color: #f1f5f9;
    border-radius: 0 0 12px 12px;
  }
  .divider {
    height: 2px;
    background: linear-gradient(to right, transparent, #667eea, transparent);
    margin: 30px 0;
    border-radius: 1px;
  }
  .highlight {
    background: linear-gradient(120deg, #a8edea 0%, #fed6e3 100%);
    padding: 2px 8px;
    border-radius: 4px;
    font-weight: 600;
  }
  .emoji {
    font-size: 1.2em;
    margin-right: 8px;
  }
</style>
`;

export class EmailTemplates {
  private static getBaseTemplate(content: string): string {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ZipClinical</title>
  ${getBaseStyles()}
</head>
<body style="margin: 0; padding: 20px; background-color: #f8fafc;">
  <div class="email-container">
    ${content}
  </div>
</body>
</html>
    `;
  }

  static welcomeEmail(data: EmailTemplateData): EmailTemplate {
    const { firstName, frontendUrl } = data;
    const dashboardUrl = `${frontendUrl}/dashboard`;
    
    const content = `
      <div class="email-header">
        <h1 style="margin: 0 0 10px 0; font-size: 28px;">🎉 Welcome to ZipClinical! 🎉</h1>
        <p style="margin: 0; font-size: 18px; opacity: 0.9;">Your Journey to Smarter Clinical Documentation Starts Here</p>
      </div>
      
      <div class="email-body">
        <p style="font-size: 16px; margin-bottom: 20px;">Hi ${firstName}! 👋</p>
        
        <p style="font-size: 16px; margin-bottom: 20px;">
          Welcome to <span class="highlight">ZipClinical</span>! We're excited to have you join our growing community of healthcare professionals committed to transforming clinical documentation. 🏥✨
        </p>
        
        <p style="font-size: 16px; margin-bottom: 25px;">
          ZipClinical is here to streamline your workflow, minimize administrative tasks, and give you more time for patient care. We're your partner in making documentation faster and more accurate. Jump back into your account, continue documenting, and let ZipClinical handle the rest. 📝⚡
        </p>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="${dashboardUrl}" class="cta-button">🚀 Go to ZipClinical Dashboard</a>
        </div>
        
        <div class="divider"></div>
        
        <h3 style="color: #2d3748; margin: 30px 0 20px 0; font-size: 20px;">🌟 Here's what you can do with ZipClinical:</h3>
        
        <ul class="feature-list">
          <li><span class="emoji">🤖</span><strong>AI-Powered Documentation:</strong> Automatically generate comprehensive clinical notes with precision and speed.</li>
          
          <li><span class="emoji">📱</span><strong>Take Your Documentation on the Go:</strong> Access ZipClinical from any device and continue documenting easily wherever you are.</li>
          
          <li><span class="emoji">🎨</span><strong>Custom Note Formatting:</strong> Personalize your notes to fit your exact style, templates, and clinical needs. Choose from various templates like SOAP, H&P, BIRP, or create custom forms that match your workflow.</li>
          
          <li><span class="emoji">🔧</span><strong>Template Builder:</strong> Easily create and customize templates for any clinical scenario, ensuring consistent and tailored documentation.</li>
          
          <li><span class="emoji">✏️</span><strong>Smart Edit:</strong> Automatically add context and apply rules to your notes after they're generated, making your documentation more complete and accurate.</li>
          
          <li><span class="emoji">💊</span><strong>Automated Medical Coding:</strong> Receive accurate ICD-10 & CPT coding recommendations directly within your notes to simplify billing and improve compliance.</li>
          
          <li><span class="emoji">🌍</span><strong>Multi-Language Support:</strong> We support 60+ languages so you can switch between dialects in the same session and maintain accuracy.</li>
          
          <li><span class="emoji">🎧</span><strong>Dedicated Support:</strong> Our team is always ready to assist you with any questions or issues, ensuring a seamless experience.</li>
        </ul>
        
        <div class="divider"></div>
        
        <p style="font-size: 16px; margin-bottom: 20px;">We're here to support you every step of the way. Welcome aboard! 🚢</p>
        
        <p style="font-size: 16px; margin-bottom: 5px;">Best regards,</p>
        <p style="font-size: 16px; font-weight: 600; color: #667eea; margin-bottom: 20px;">The ZipClinical Team 💙</p>
        
        <p style="font-style: italic; font-size: 14px; color: #64748b; margin: 0;">
          <em>P.S. Have questions? Need help? We've got you covered—just reach out! 📞💬</em>
        </p>
      </div>
      
      <div class="footer">
        <p style="margin: 0 0 10px 0;">© 2024 ZipClinical. All rights reserved.</p>
        <p style="margin: 0;">You received this email because you signed up for ZipClinical.</p>
      </div>
    `;

    return {
      subject: `🎉 Welcome to ZipClinical, ${firstName}!`,
      html: this.getBaseTemplate(content),
      text: `Welcome to ZipClinical, ${firstName}!

We're excited to have you join our growing community of healthcare professionals committed to transforming clinical documentation.

ZipClinical is here to streamline your workflow, minimize administrative tasks, and give you more time for patient care.

Visit your dashboard: ${dashboardUrl}

Here's what you can do:
- AI-Powered Documentation: Generate comprehensive clinical notes automatically
- Mobile Access: Access from any device
- Custom Note Formatting: Personalize templates for your workflow
- Template Builder: Create custom templates for any scenario
- Smart Edit: Add context and rules automatically
- Automated Medical Coding: Get ICD-10 & CPT recommendations
- Multi-Language Support: 60+ languages supported
- Dedicated Support: Always here to help

We're here to support you every step of the way. Welcome aboard!

Best regards,
The ZipClinical Team

P.S. Have questions? Need help? We've got you covered—just reach out!`
    };
  }

  static emailVerification(data: EmailTemplateData): EmailTemplate {
    const { firstName, verificationUrl } = data;
    
    const content = `
      <div class="email-header">
        <h1 style="margin: 0 0 10px 0; font-size: 28px;">📧 Verify Your Email Address</h1>
        <p style="margin: 0; font-size: 18px; opacity: 0.9;">One More Step to Get Started!</p>
      </div>
      
      <div class="email-body">
        <p style="font-size: 16px; margin-bottom: 20px;">Hello ${firstName}! 👋</p>
        
        <p style="font-size: 16px; margin-bottom: 20px;">
          Thank you for signing up for <span class="highlight">ZipClinical</span>! To complete your registration and secure your account, please verify your email address. 🔐
        </p>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="${verificationUrl}" class="cta-button">✅ Verify Email Address</a>
        </div>
        
        <p style="font-size: 14px; color: #64748b; margin-bottom: 15px;">
          If the button doesn't work, copy and paste this link into your browser:
        </p>
        <p style="font-size: 14px; word-break: break-all; background: #f1f5f9; padding: 10px; border-radius: 6px; margin-bottom: 20px;">
          ${verificationUrl}
        </p>
        
        <p style="font-size: 14px; color: #e53e3e; margin-bottom: 20px;">⏰ This verification link will expire in 24 hours for security reasons.</p>
        
        <p style="font-size: 14px; color: #64748b; margin-bottom: 20px;">
          If you didn't create an account with ZipClinical, you can safely ignore this email. ❌
        </p>
        
        <p style="font-size: 16px; margin-bottom: 5px;">Best regards,</p>
        <p style="font-size: 16px; font-weight: 600; color: #667eea; margin: 0;">The ZipClinical Team 💙</p>
      </div>
      
      <div class="footer">
        <p style="margin: 0;">© 2024 ZipClinical. All rights reserved.</p>
      </div>
    `;

    return {
      subject: `📧 Verify your ZipClinical account, ${firstName}`,
      html: this.getBaseTemplate(content),
      text: `Verify Your Email Address

Hello ${firstName}!

Thank you for signing up for ZipClinical! To complete your registration and secure your account, please verify your email address.

Verification link: ${verificationUrl}

This verification link will expire in 24 hours for security reasons.

If you didn't create an account with ZipClinical, you can safely ignore this email.

Best regards,
The ZipClinical Team`
    };
  }

  static passwordReset(data: EmailTemplateData): EmailTemplate {
    const { firstName, resetUrl } = data;
    
    const content = `
      <div class="email-header">
        <h1 style="margin: 0 0 10px 0; font-size: 28px;">🔑 Password Reset Request</h1>
        <p style="margin: 0; font-size: 18px; opacity: 0.9;">Let's Get You Back Into Your Account</p>
      </div>
      
      <div class="email-body">
        <p style="font-size: 16px; margin-bottom: 20px;">Hello ${firstName}! 👋</p>
        
        <p style="font-size: 16px; margin-bottom: 20px;">
          We received a request to reset your password for your <span class="highlight">ZipClinical</span> account. 🔐
        </p>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetUrl}" class="cta-button">🔒 Reset Your Password</a>
        </div>
        
        <p style="font-size: 14px; color: #64748b; margin-bottom: 15px;">
          If the button doesn't work, copy and paste this link into your browser:
        </p>
        <p style="font-size: 14px; word-break: break-all; background: #f1f5f9; padding: 10px; border-radius: 6px; margin-bottom: 20px;">
          ${resetUrl}
        </p>
        
        <p style="font-size: 14px; color: #e53e3e; margin-bottom: 20px;">⏰ This reset link will expire in 1 hour for security reasons.</p>
        
        <p style="font-size: 14px; color: #64748b; margin-bottom: 20px;">
          If you didn't request this password reset, please ignore this email. Your password will remain unchanged. ❌
        </p>
        
        <p style="font-size: 16px; margin-bottom: 5px;">Best regards,</p>
        <p style="font-size: 16px; font-weight: 600; color: #667eea; margin: 0;">The ZipClinical Team 💙</p>
      </div>
      
      <div class="footer">
        <p style="margin: 0;">© 2024 ZipClinical. All rights reserved.</p>
      </div>
    `;

    return {
      subject: `🔑 Reset your ZipClinical password, ${firstName}`,
      html: this.getBaseTemplate(content),
      text: `Password Reset Request

Hello ${firstName}!

We received a request to reset your password for your ZipClinical account.

Reset link: ${resetUrl}

This reset link will expire in 1 hour for security reasons.

If you didn't request this password reset, please ignore this email. Your password will remain unchanged.

Best regards,
The ZipClinical Team`
    };
  }

  static teamInvitation(data: EmailTemplateData): EmailTemplate {
    const { inviterName, organizationName, invitationUrl } = data;
    
    const content = `
      <div class="email-header">
        <h1 style="margin: 0 0 10px 0; font-size: 28px;">🎊 You're Invited to Join ZipClinical!</h1>
        <p style="margin: 0; font-size: 18px; opacity: 0.9;">${inviterName} has invited you to collaborate</p>
      </div>
      
      <div class="email-body">
        <p style="font-size: 16px; margin-bottom: 20px;">Hello! 👋</p>
        
        <p style="font-size: 16px; margin-bottom: 20px;">
          <strong>${inviterName}</strong> has invited you to join their organization <span class="highlight">${organizationName}</span> on ZipClinical! 🏥
        </p>
        
        <p style="font-size: 16px; margin-bottom: 25px;">
          ZipClinical is a powerful clinical documentation platform that helps healthcare professionals streamline their workflow and improve patient care. 📝✨
        </p>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="${invitationUrl}" class="cta-button">🚀 Accept Invitation</a>
        </div>
        
        <p style="font-size: 16px; margin-bottom: 15px;">If you're not familiar with ZipClinical, here's what you can expect:</p>
        
        <ul class="feature-list">
          <li><span class="emoji">🤖</span>AI-powered clinical documentation</li>
          <li><span class="emoji">📱</span>Access from any device</li>
          <li><span class="emoji">🎨</span>Customizable templates</li>
          <li><span class="emoji">💊</span>Automated medical coding</li>
          <li><span class="emoji">🌍</span>Multi-language support</li>
        </ul>
        
        <p style="font-size: 14px; color: #e53e3e; margin-bottom: 20px;">⏰ This invitation will expire in 7 days.</p>
        
        <p style="font-size: 16px; margin-bottom: 5px;">Best regards,</p>
        <p style="font-size: 16px; font-weight: 600; color: #667eea; margin: 0;">The ZipClinical Team 💙</p>
      </div>
      
      <div class="footer">
        <p style="margin: 0;">© 2024 ZipClinical. All rights reserved.</p>
      </div>
    `;

    return {
      subject: `🎊 ${inviterName} invited you to join ${organizationName} on ZipClinical`,
      html: this.getBaseTemplate(content),
      text: `You're Invited to Join ZipClinical!

Hello!

${inviterName} has invited you to join their organization ${organizationName} on ZipClinical!

ZipClinical is a powerful clinical documentation platform that helps healthcare professionals streamline their workflow and improve patient care.

Accept invitation: ${invitationUrl}

What you can expect:
- AI-powered clinical documentation
- Access from any device
- Customizable templates
- Automated medical coding
- Multi-language support

This invitation will expire in 7 days.

Best regards,
The ZipClinical Team`
    };
  }

  static accountActivation(data: EmailTemplateData): EmailTemplate {
    const { firstName, dashboardUrl } = data;
    
    const content = `
      <div class="email-header">
        <h1 style="margin: 0 0 10px 0; font-size: 28px;">🎉 Your Account is Now Active!</h1>
        <p style="margin: 0; font-size: 18px; opacity: 0.9;">Welcome to the ZipClinical Family</p>
      </div>
      
      <div class="email-body">
        <p style="font-size: 16px; margin-bottom: 20px;">Congratulations ${firstName}! 🎊</p>
        
        <p style="font-size: 16px; margin-bottom: 25px;">
          Your <span class="highlight">ZipClinical</span> account has been successfully activated and is ready to use! 🚀
        </p>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="${dashboardUrl}" class="cta-button">🏥 Start Using ZipClinical</a>
        </div>
        
        <h3 style="color: #2d3748; margin: 30px 0 20px 0; font-size: 20px;">🌟 Quick Start Tips:</h3>
        
        <ul class="feature-list">
          <li><span class="emoji">📝</span>Create your first clinical note using our AI assistant</li>
          <li><span class="emoji">🎨</span>Customize your templates to match your workflow</li>
          <li><span class="emoji">👥</span>Invite team members to collaborate</li>
          <li><span class="emoji">📊</span>Explore our dashboard and analytics</li>
        </ul>
        
        <p style="font-size: 16px; margin-bottom: 20px;">Need help getting started? Our support team is here for you! 🎧</p>
        
        <p style="font-size: 16px; margin-bottom: 5px;">Best regards,</p>
        <p style="font-size: 16px; font-weight: 600; color: #667eea; margin: 0;">The ZipClinical Team 💙</p>
      </div>
      
      <div class="footer">
        <p style="margin: 0;">© 2024 ZipClinical. All rights reserved.</p>
      </div>
    `;

    return {
      subject: `🎉 Your ZipClinical account is active, ${firstName}!`,
      html: this.getBaseTemplate(content),
      text: `Your Account is Now Active!

Congratulations ${firstName}!

Your ZipClinical account has been successfully activated and is ready to use!

Start using ZipClinical: ${dashboardUrl}

Quick Start Tips:
- Create your first clinical note using our AI assistant
- Customize your templates to match your workflow
- Invite team members to collaborate
- Explore our dashboard and analytics

Need help getting started? Our support team is here for you!

Best regards,
The ZipClinical Team`
    };
  }

  static notification(data: EmailTemplateData & { 
    notificationTitle: string; 
    notificationMessage: string; 
    actionUrl?: string; 
    actionButtonText?: string; 
  }): EmailTemplate {
    const { firstName, notificationTitle, notificationMessage, actionUrl, actionButtonText } = data;
    
    let actionButton = '';
    if (actionUrl && actionButtonText) {
      actionButton = `
        <div style="text-align: center; margin: 30px 0;">
          <a href="${actionUrl}" class="cta-button">${actionButtonText}</a>
        </div>
      `;
    }
    
    const content = `
      <div class="email-header">
        <h1 style="margin: 0 0 10px 0; font-size: 28px;">🔔 ${notificationTitle}</h1>
        <p style="margin: 0; font-size: 18px; opacity: 0.9;">Important Update from ZipClinical</p>
      </div>
      
      <div class="email-body">
        <p style="font-size: 16px; margin-bottom: 20px;">Hello ${firstName}! 👋</p>
        
        <p style="font-size: 16px; margin-bottom: 25px;">${notificationMessage}</p>
        
        ${actionButton}
        
        <p style="font-size: 14px; color: #64748b; margin-bottom: 20px;">
          If you have any questions or need assistance, please don't hesitate to reach out to our support team. 🎧
        </p>
        
        <p style="font-size: 16px; margin-bottom: 5px;">Best regards,</p>
        <p style="font-size: 16px; font-weight: 600; color: #667eea; margin: 0;">The ZipClinical Team 💙</p>
      </div>
      
      <div class="footer">
        <p style="margin: 0 0 10px 0;">© 2024 ZipClinical. All rights reserved.</p>
        <p style="margin: 0;">You can manage your notification preferences in your account settings.</p>
      </div>
    `;

    return {
      subject: `🔔 ${notificationTitle} - ZipClinical`,
      html: this.getBaseTemplate(content),
      text: `${notificationTitle}

Hello ${firstName}!

${notificationMessage}

${actionUrl ? `Action link: ${actionUrl}` : ''}

If you have any questions or need assistance, please don't hesitate to reach out to our support team.

Best regards,
The ZipClinical Team

You can manage your notification preferences in your account settings.`
    };
  }
}

// Helper functions for easy access
export const generateWelcomeEmail = (data: EmailTemplateData): EmailTemplate => {
  return EmailTemplates.welcomeEmail(data);
};

export const generateVerificationEmail = (data: EmailTemplateData): EmailTemplate => {
  return EmailTemplates.emailVerification(data);
};

export const generatePasswordResetEmail = (data: EmailTemplateData): EmailTemplate => {
  return EmailTemplates.passwordReset(data);
};

export const generateTeamInvitationEmail = (data: EmailTemplateData): EmailTemplate => {
  return EmailTemplates.teamInvitation(data);
};

export const generateAccountActivationEmail = (data: EmailTemplateData): EmailTemplate => {
  return EmailTemplates.accountActivation(data);
};

export const generateNotificationEmail = (
  data: EmailTemplateData & { 
    notificationTitle: string; 
    notificationMessage: string; 
    actionUrl?: string; 
    actionButtonText?: string; 
  }
): EmailTemplate => {
  return EmailTemplates.notification(data);
}; 