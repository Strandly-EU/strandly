import { SignUp } from "@clerk/clerk-react";

const SignUpClientPage = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 sm:p-8">
      <SignUp 
        path="/signup/client"
        routing="path"
        signInUrl="/client/sign-in"
        redirectUrl="/onboarding/client"
        unsafeMetadata={{
          userType: 'client'
        }}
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
          }
        }}
      />
    </div>
  );
};

export default SignUpClientPage;