import { SignIn } from '@clerk/clerk-react';

const SignInPage = () => {
  return (
    <div className="flex justify-center items-center min-h-screen bg-background">
      <div className="w-full max-w-md relative">
        <SignIn 
          path="/sign-in" 
          routing="path"
          signUpUrl="/sign-up"
          fallbackRedirectUrl="/stylist/dashboard"
          appearance={{
            elements: {
              rootBox: "w-full max-w-md",
              card: "bg-background border border-border/30 rounded-lg shadow-none",
              headerTitle: "font-display text-3xl text-foreground",
              headerSubtitle: "font-body text-foreground/80",
              formFieldLabel: "font-body text-foreground/80",
              formFieldInput: "bg-background border-border/30 rounded-md focus:border-primary focus:ring-primary",
              formButtonPrimary: "bg-primary text-primary-foreground hover:bg-primary/90",
              footerActionText: "text-foreground/80",
              footerActionLink: "text-primary hover:text-primary/90",
              socialButtonsBlockButton: "bg-white text-foreground border-border/30 hover:bg-gray-100",
            },
            layout: {
              socialButtonsPlacement: "bottom"
            }
          }}
        />
      </div>
    </div>
  );
};

export default SignInPage;
