# Google OAuth Setup Guide

## Backend Configuration (.env)

Add these environment variables to your `backend/.env` file:

```env
# Google OAuth Configuration
GOOGLE_CLIENT_ID=your_google_client_id_here
GOOGLE_CLIENT_SECRET=your_google_client_secret_here
GOOGLE_REDIRECT_URI=https://www.zipclinical.com/google-oauth
```

## Frontend Configuration (.env.local)

Add these environment variables to your `frontend/.env.local` file:

```env
# Google OAuth Configuration (only Client ID needed on frontend)
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your_google_client_id_here

# API Configuration  
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

**Note:** The `GOOGLE_CLIENT_SECRET` is only needed on the backend for security reasons.

## Google Cloud Console Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the Google+ API
4. Go to "Credentials" in the sidebar
5. Click "Create Credentials" > "OAuth 2.0 Client IDs"
6. Configure the consent screen first if prompted
7. For Application type, select "Web application"
8. Add authorized redirect URIs:
   - `https://www.zipclinical.com/google-oauth`
   - `http://localhost:3000/google-oauth` (for development)
9. Copy the Client ID and Client Secret to your environment files

## How it Works (Secure Implementation)

1. **Frontend**: User clicks "Continue with Google" button
2. **Frontend**: User is redirected to Google's OAuth consent screen
3. **Google**: After consent, Google redirects back to `/google-oauth` with an authorization code
4. **Frontend**: The callback page captures the authorization code and state
5. **Frontend**: Sends the authorization code securely to our backend via `/auth/google-oauth-callback`
6. **Backend**: Exchanges authorization code for access token using client secret
7. **Backend**: Retrieves user info from Google's API
8. **Backend**: Validates user exists in our database
9. **Backend**: Generates JWT tokens and returns user data
10. **Frontend**: Stores tokens and redirects to dashboard

## Security Features

- ✅ **Client Secret Protection**: Client secret never exposed to frontend
- ✅ **State Parameter Validation**: Prevents CSRF attacks
- ✅ **Server-side Token Exchange**: Secure authorization code flow
- ✅ **JWT Token Generation**: Consistent with existing auth system
- ✅ **Email Verification**: Automatically verifies email for Google users
- ✅ **Avatar Sync**: Updates user avatar from Google profile

## Error Handling

The implementation includes comprehensive error handling for:
- Invalid or missing authorization codes
- Token exchange failures
- User data retrieval failures
- Authentication failures
- Network errors

## Testing

1. Make sure your environment variables are set correctly
2. Start your backend server
3. Start your frontend development server
4. Navigate to the sign-in page
5. Click "Continue with Google"
6. Complete the OAuth flow
7. Verify successful authentication 