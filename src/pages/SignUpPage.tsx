import { SignUp } from '@clerk/clerk-react';

const SignUpPage = () => (
  <div className="flex justify-center items-center h-screen">
    <SignUp path="/sign-up" routing="path" />
  </div>
);

export default SignUpPage;
