
import { useState } from 'react';
import { useSignUp } from '@clerk/clerk-react';
import { Link } from 'react-router-dom';
import { hybridAuth } from '@/lib/auth-hybrid';
import GoogleLogo from '@/components/GoogleLogo';
import PhoneInput from 'react-phone-number-input';
import type { E164Number } from 'libphonenumber-js/core'; 
import 'react-phone-number-input/style.css';

const SignUpClientPage = () => {
  const { isLoaded, signUp, setActive } = useSignUp();
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    confirm_password: '',
  });
  const [phone, setPhone] = useState<E164Number | undefined>();
  const [step, setStep] = useState('form');
  const [verificationCode, setVerificationCode] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.password !== formData.confirm_password) {
      alert("Passwords don't match");
      return;
    }
    if (!isLoaded) return;

    try {
      await signUp.create({
        emailAddress: formData.email,
        password: formData.password,
        firstName: formData.first_name,
        lastName: formData.last_name,
        unsafeMetadata: {
          userType: 'client',
          phone: phone,
        }
      });

      await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
      setStep('verification');

    } catch (err: any) {
      // console.error(JSON.stringify(err, null, 2));
    }
  };

  const handleVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoaded) return;

    try {
      const completeSignUp = await signUp.attemptEmailAddressVerification({
        code: verificationCode,
      });

      if (completeSignUp.status === 'complete') {
        await setActive({ session: completeSignUp.createdSessionId });
        
        // Create user in Directus
        if (completeSignUp.createdUserId) {
          await hybridAuth.createDirectusUserFromClerk({
            email: formData.email,
            firstName: formData.first_name,
            lastName: formData.last_name,
            userType: 'client',
            clerkId: completeSignUp.createdUserId,
          });
        }

        window.location.href = '/onboarding/client';
      } else {
        // console.error(JSON.stringify(completeSignUp, null, 2));
      }
    } catch (err: any) {
      // console.error(JSON.stringify(err, null, 2));
    }
  };

  if (step === 'verification') {
    return (
      <div className="flex justify-center items-center min-h-screen bg-background p-4 font-body">
        <div className="w-full max-w-md p-8 space-y-6 bg-background border border-border/30 rounded-lg">
          <h2 className="font-display text-3xl text-center text-foreground">Verify Your Email</h2>
          <form onSubmit={handleVerification} className="space-y-4 mt-4">
            <div>
              <label className="text-foreground">Verification Code</label>
              <input type="text" value={verificationCode} onChange={(e) => setVerificationCode(e.target.value)} className="w-full p-3 bg-background border border-border/30 rounded-md focus:border-primary focus:ring-primary" />
            </div>
            <button type="submit" className="w-full p-3 bg-primary text-white rounded-md">Verify</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 sm:p-8 font-body text-foreground">
      <div className="text-center mb-8">
        <Link to="/sign-up" className="font-display text-lg text-foreground/80 hover:text-foreground">← Back to Account Type</Link>
        <h1 className="font-display text-4xl sm:text-5xl mt-4 text-foreground">Create Client Account</h1>
        <p className="text-lg text-foreground/80">Join our community and find your perfect stylist</p>
      </div>

      <form onSubmit={handleSubmit} className="max-w-2xl mx-auto p-6 sm:p-8 border border-border/30 rounded-lg space-y-6 bg-background">
        <div>
          <h2 className="font-display text-2xl mb-2 text-foreground">Client Registration</h2>
          <p className="text-foreground/80">Tell us about yourself</p>
        </div>

        <div className="border-t border-border/30 pt-6">
          <h3 className="font-display text-xl mb-4 text-foreground">Personal Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-foreground/80">First Name *</label>
              <input type="text" name="first_name" value={formData.first_name} onChange={handleChange} required className="w-full p-3 bg-background border border-border/30 rounded-md focus:border-primary focus:ring-primary" />
            </div>
            <div>
              <label className="text-foreground/80">Last Name *</label>
              <input type="text" name="last_name" value={formData.last_name} onChange={handleChange} required className="w-full p-3 bg-background border border-border/30 rounded-md focus:border-primary focus:ring-primary" />
            </div>
          </div>
          <div className="mt-4">
            <label className="text-foreground/80">Email Address *</label>
            <input type="email" name="email" value={formData.email} onChange={handleChange} required className="w-full p-3 bg-background border border-border/30 rounded-md focus:border-primary focus:ring-primary" />
          </div>
          <div className="mt-4">
            <label className="text-foreground/80">Phone Number</label>
            <PhoneInput
              international
              defaultCountry="US"
              value={phone}
              onChange={setPhone}
              className="w-full p-3 bg-background border border-border/30 rounded-md focus:border-primary focus:ring-primary"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            <div>
              <label className="text-foreground/80">Password *</label>
              <input type="password" name="password" value={formData.password} onChange={handleChange} required className="w-full p-3 bg-background border border-border/30 rounded-md focus:border-primary focus:ring-primary" />
            </div>
            <div>
              <label className="text-foreground/80">Confirm Password *</label>
              <input type="password" name="confirm_password" value={formData.confirm_password} onChange={handleChange} required className="w-full p-3 bg-background border border-border/30 rounded-md focus:border-primary focus:ring-primary" />
            </div>
          </div>
        </div>

        <button type="submit" className="w-full p-4 bg-foreground text-background font-display text-xl rounded-md">Create Client Account</button>

        <div className="text-center text-sm text-foreground/80">OR CONTINUE WITH</div>

        <button type="button" className="w-full p-4 bg-white text-foreground border border-border/30 rounded-md flex items-center justify-center">
          <GoogleLogo />
          Sign in with Google
        </button>
      </form>
    </div>
  );
};

export default SignUpClientPage;
