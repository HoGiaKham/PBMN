'use client';
import { useEffect } from 'react';

const FACEBOOK_APP_ID = 'YOUR_FACEBOOK_APP_ID';

declare global {
  interface Window {
    fbAsyncInit: () => void;
    FB: any;
  }
}

export default function FacebookLoginButton() {
  useEffect(() => {
    // Load Facebook SDK
    const loadFacebookSDK = () => {
      if (document.getElementById('facebook-jssdk')) return;

      const script = document.createElement('script');
      script.id = 'facebook-jssdk';
      script.src = 'https://connect.facebook.net/en_US/sdk.js';
      document.body.appendChild(script);

      window.fbAsyncInit = () => {
        window.FB.init({
          appId: FACEBOOK_APP_ID,
          cookie: true,
          xfbml: true,
          version: 'v19.0',
        });
      };
    };

    loadFacebookSDK();
  }, []);

  const handleLogin = () => {
    window.FB.login(
      (response: any) => {
        if (response.authResponse) {
          const { accessToken, userID } = response.authResponse;
          console.log('Access Token:', accessToken);
          console.log('User ID:', userID);

          // Fetch user profile
          window.FB.api('/me', { fields: 'name,email,picture' }, function (userInfo: any) {
            console.log('User Info:', userInfo);
            // Optional: send to your backend here
          });
        } else {
          console.log('User cancelled login or did not fully authorize.');
        }
      },
      { scope: 'email,public_profile' }
    );
  };

  return (
    <button
      onClick={handleLogin}
      className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
    >
      Đăng nhập với Facebook
    </button>
  );
}
