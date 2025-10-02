
import { Link } from 'react-router-dom';

const SignUpChooserPage = () => {
  return (
    <div className="min-h-screen flex flex-col justify-center items-center bg-background p-4">
      <h1 className="text-4xl sm:text-5xl font-bold mb-8 text-center">Join Strandly</h1>
      <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4 w-full max-w-md">
        <Link to="/sign-up/client" className="w-full px-6 py-4 bg-primary text-white rounded-lg text-lg text-center">
          Sign up as a Client
        </Link>
        <Link to="/sign-up/stylist" className="w-full px-6 py-4 bg-secondary text-primary rounded-lg text-lg border border-primary text-center">
          Sign up as a Stylist
        </Link>
      </div>
    </div>
  );
};

export default SignUpChooserPage;
