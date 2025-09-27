import { toast } from "@/hooks/use-toast";

export const useToastSimple = () => {
  const showSuccess = (title: string, description?: string) => {
    return toast({
      variant: "success",
      title: title,
      description,
      duration: 5000,
    });
  };

  const showError = (title: string, description?: string) => {
    return toast({
      variant: "destructive",
      title: title,
      description,
      duration: 7000,
    });
  };

  const showValidationError = (field: string, message: string) => {
    return showError(`Invalid ${field}`, message);
  };

  const showFormError = (message: string) => {
    return showError("Form Error", message);
  };

  const showBookingSuccess = (message: string) => {
    return showSuccess("Booking Confirmed", message);
  };

  const showBookingError = (message: string) => {
    return showError("Booking Failed", message);
  };

  return {
    showSuccess,
    showError,
    showValidationError,
    showFormError,
    showBookingSuccess,
    showBookingError,
  };
};

