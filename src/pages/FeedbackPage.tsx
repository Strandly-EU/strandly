import React from 'react';
import { FeedbackForm } from '@/components/feedback/FeedbackForm';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { MessageSquare, Bug, Lightbulb, Info } from 'lucide-react';

const FeedbackPage = () => {
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [selectedType, setSelectedType] = React.useState<'bug' | 'feature_request' | 'feedback' | 'general'>('general');

  const feedbackTypes = [
    {
      type: 'bug' as const,
      title: 'Report a Bug',
      description: 'Found something that\'s not working? Let us know!',
      icon: Bug,
      color: 'text-red-500'
    },
    {
      type: 'feature_request' as const,
      title: 'Request a Feature',
      description: 'Have an idea for a new feature? We\'d love to hear it!',
      icon: Lightbulb,
      color: 'text-yellow-500'
    },
    {
      type: 'feedback' as const,
      title: 'General Feedback',
      description: 'Share your thoughts and suggestions with us.',
      icon: MessageSquare,
      color: 'text-blue-500'
    },
    {
      type: 'general' as const,
      title: 'General Inquiry',
      description: 'Have a question or need help? Contact us.',
      icon: Info,
      color: 'text-green-500'
    }
  ];

  const handleFeedbackTypeClick = (type: 'bug' | 'feature_request' | 'feedback' | 'general') => {
    setSelectedType(type);
    setIsFormOpen(true);
  };

  return (
    <div className="min-h-screen bg-background p-4 sm:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-display font-bold text-foreground mb-4">
            Feedback & Support
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            We value your input! Help us improve Strandly by sharing your feedback, reporting bugs, or requesting new features.
          </p>
        </div>

        {/* Feedback Type Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          {feedbackTypes.map((feedback) => {
            const Icon = feedback.icon;
            return (
              <Card
                key={feedback.type}
                className="cursor-pointer hover:shadow-lg transition-shadow hover:border-primary"
                onClick={() => handleFeedbackTypeClick(feedback.type)}
              >
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <Icon className={`h-8 w-8 ${feedback.color}`} />
                    <CardTitle>{feedback.title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base">
                    {feedback.description}
                  </CardDescription>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Additional Information */}
        <Card className="bg-primary/5">
          <CardHeader>
            <CardTitle>Before You Submit</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-muted-foreground">
              <li>• Provide as much detail as possible about your feedback or issue</li>
              <li>• For bug reports, include steps to reproduce the problem</li>
              <li>• For feature requests, explain how it would benefit you</li>
              <li>• We'll follow up with you at the email address associated with your account</li>
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Feedback Form Dialog */}
      <FeedbackForm
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        initialType={selectedType}
      />
    </div>
  );
};

export default FeedbackPage;

