import { logger } from '@/utils/logger';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { CheckCircle, AlertCircle, Phone, CreditCard, Camera, Image, Instagram, Clock, Briefcase, Type, FileText } from 'lucide-react';
import { useStylistData } from '@/hooks/useStylistData';

interface ProfileCompletionBannerProps {
  onDismiss?: () => void;
  onEdit?: (section: string) => void;
  billingReady?: boolean;
}

export const ProfileCompletionBanner: React.FC<ProfileCompletionBannerProps> = ({
  onEdit,
  billingReady = true // Default to true to not show error if not passed
}) => {
  const { stylistData } = useStylistData();
  // const [isDismissed, setIsDismissed] = React.useState(false);

  if (!stylistData) {
    return null;
  }

  // Temporarily disable dismissal to ensure banner is always visible
  // if (isDismissed) {
  //   return null;
  // }

  const calculateCompletion = () => {
    const fields = [
      { key: 'business_name', label: 'Business Name', required: true },
      { key: 'headline', label: 'Headline', required: true },
      { key: 'bio', label: 'Bio', required: true },
      { key: 'phone_number', label: 'Phone Number', required: true },
      { key: 'billing_setup', label: 'Payment Setup', required: true },
      { key: 'cover_image', label: 'Profile Photo', required: true }, // Changed to required
      { key: 'portfolio', label: 'Portfolio Images', required: false },
      { key: 'social_instagram', label: 'Social Media', required: false },
      { key: 'availability', label: 'Business Hours', required: true }, // Changed to required
    ];

    const completed = fields.filter(field => {
      // Special handling for billing_setup field
      if (field.key === 'billing_setup') {
        return billingReady === true;
      }

      const value = field.key === 'phone_number'
        ? stylistData.profile?.[field.key as keyof typeof stylistData.profile]
        : (stylistData.stylist as any)?.[field.key];

      // Debug phone number detection
      if (field.key === 'phone_number') {
        logger.debug('🔍 ProfileCompletionBanner: Phone number detection:', {
          phoneNumber: value,
          hasValue: !!value,
          notEmpty: value !== '',
          type: typeof value,
          length: value?.length
        });
      }

      if (field.key === 'portfolio') {
        return value && Array.isArray(value) && value.length > 0;
      }

      return value && value !== '';
    });

    const requiredCompleted = fields
      .filter(field => field.required)
      .filter(field => {
        // Special handling for billing_setup field
        if (field.key === 'billing_setup') {
          return billingReady === true;
        }

        const value = field.key === 'phone_number'
          ? stylistData.profile?.[field.key as keyof typeof stylistData.profile]
          : (stylistData.stylist as any)?.[field.key];

        // Debug required fields detection
        if (field.key === 'phone_number') {
          logger.debug('🔍 ProfileCompletionBanner: Required phone number detection:', {
            phoneNumber: value,
            hasValue: !!value,
            notEmpty: value !== '',
            isRequired: field.required
          });
        }

        return value && value !== '';
      });

    const totalFields = fields.length;
    const completedFields = completed.length;
    const requiredFields = fields.filter(field => field.required).length;
    const completedRequired = requiredCompleted.length;

    const percentage = Math.round((completedFields / totalFields) * 100);
    const isRequiredComplete = completedRequired === requiredFields;

    return {
      percentage,
      completedFields,
      totalFields,
      completedRequired,
      requiredFields,
      isRequiredComplete,
      missingFields: fields.filter(field => {
        // Special handling for billing_setup field
        if (field.key === 'billing_setup') {
          return billingReady !== true;
        }

        const value = field.key === 'phone_number'
          ? stylistData.profile?.[field.key as keyof typeof stylistData.profile]
          : (stylistData.stylist as any)?.[field.key];

        // Debug missing fields detection
        if (field.key === 'phone_number') {
          logger.debug('🔍 ProfileCompletionBanner: Missing phone number detection:', {
            phoneNumber: value,
            hasValue: !!value,
            notEmpty: value !== '',
            isMissing: !value || value === ''
          });
        }

        if (field.key === 'portfolio') {
          return !value || !Array.isArray(value) || value.length === 0;
        }

        return !value || value === '';
      })
    };
  };

  const completion = calculateCompletion();

  // Debug overall completion status
  logger.debug('🔍 ProfileCompletionBanner: Overall completion status:', {
    percentage: completion.percentage,
    completedFields: completion.completedFields,
    totalFields: completion.totalFields,
    completedRequired: completion.completedRequired,
    requiredFields: completion.requiredFields,
    isRequiredComplete: completion.isRequiredComplete,
    missingFields: completion.missingFields.map(f => f.label),
    stylistData: stylistData ? 'Present' : 'Missing'
  });

  // const handleDismiss = () => {
  //   setIsDismissed(true);
  //   onDismiss?.();
  // };

  const handleEditField = (fieldKey: string) => {
    onEdit?.(fieldKey);
  };

  const getFieldIcon = (fieldKey: string) => {
    const iconClass = "w-3 h-3 mr-1";
    switch (fieldKey) {
      case 'phone_number': return <Phone className={iconClass} />;
      case 'billing_setup': return <CreditCard className={iconClass} />;
      case 'cover_image': return <Camera className={iconClass} />;
      case 'portfolio': return <Image className={iconClass} />;
      case 'social_instagram': return <Instagram className={iconClass} />;
      case 'availability': return <Clock className={iconClass} />;
      case 'business_name': return <Briefcase className={iconClass} />;
      case 'headline': return <Type className={iconClass} />;
      case 'bio': return <FileText className={iconClass} />;
      default: return <AlertCircle className={iconClass} />;
    }
  };

  if (completion.percentage === 100) {
    return (
      <Card className="bg-green-50 border-green-200 mb-6">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <CheckCircle className="w-5 h-5 text-green-600" />
              <div>
                <h3 className="font-medium text-green-800">Profile Complete!</h3>
                <p className="text-sm text-green-600">
                  Your profile is 100% complete and ready to attract clients.
                </p>
              </div>
            </div>
            {/* Temporarily hide dismiss button */}
            {/* <Button
              variant="ghost"
              size="sm"
              onClick={handleDismiss}
              className="text-green-600 hover:text-green-700"
            >
              <X className="w-4 h-4" />
            </Button> */}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-strandly-brown border-strandly-brown mb-6 shadow-warm">
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center space-x-3 mb-3">
              <AlertCircle className="w-5 h-5 text-[#e7cfb1]" />
              <div>
                <h3 className="font-medium text-[#e7cfb1]">Complete Your Profile</h3>
                <p className="text-sm text-[#e7cfb1]/80">
                  {completion.percentage}% complete • {completion.completedFields} of {completion.totalFields} fields filled
                </p>
              </div>
            </div>

            <div className="mb-3">
              <Progress
                value={completion.percentage}
                className="h-2 bg-warm-beige/20 [&>div]:bg-warm-beige"
              />
            </div>

            {!completion.isRequiredComplete && (
              <div className="mb-3">
                <p className="text-sm text-[#e7cfb1] font-medium mb-2">
                  Required fields missing:
                </p>
                <div className="flex flex-wrap gap-2">
                  {completion.missingFields
                    .filter(field => field.required)
                    .map(field => (
                      <Button
                        key={field.key}
                        variant="outline"
                        size="sm"
                        onClick={() => handleEditField(field.key)}
                        className="text-xs h-7 border-[#e7cfb1]/30 text-[#e7cfb1] bg-warm-beige/10 hover:bg-warm-beige/20"
                      >
                        {getFieldIcon(field.key)}
                        {field.label}
                      </Button>
                    ))}
                </div>
              </div>
            )}

            {completion.isRequiredComplete && completion.missingFields.length > 0 && (
              <div>
                <p className="text-sm text-[#e7cfb1] font-medium mb-2">
                  Optional fields to improve your profile:
                </p>
                <div className="flex flex-wrap gap-2">
                  {completion.missingFields
                    .filter(field => !field.required)
                    .slice(0, 3)
                    .map(field => (
                      <Button
                        key={field.key}
                        variant="outline"
                        size="sm"
                        onClick={() => handleEditField(field.key)}
                        className="text-xs h-7 border-[#e7cfb1]/30 text-[#e7cfb1] bg-warm-beige/10 hover:bg-warm-beige/20"
                      >
                        {getFieldIcon(field.key)}
                        {field.label}
                      </Button>
                    ))}
                  {completion.missingFields.filter(field => !field.required).length > 3 && (
                    <span className="text-xs text-[#e7cfb1]/70 px-2 py-1">
                      +{completion.missingFields.filter(field => !field.required).length - 3} more
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Temporarily hide dismiss button to ensure banner stays visible */}
          {/* <Button
            variant="ghost"
            size="sm"
            onClick={handleDismiss}
            className="text-[#e7cfb1] hover:text-[#e7cfb1]/80 hover:bg-warm-beige/10 ml-2"
          >
            <X className="w-4 h-4" />
          </Button> */}
        </div>
      </CardContent>
    </Card>
  );
};
