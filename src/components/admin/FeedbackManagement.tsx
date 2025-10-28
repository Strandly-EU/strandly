import { logger } from '@/utils/logger';

import React, { useState, useEffect } from 'react';
import { feedbackService, FeedbackData } from '@/lib/feedback-service';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Loader2, MessageSquare, Bug, Lightbulb, Info, CheckCircle, Circle, Clock } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';

const typeIcons = {
  bug: Bug,
  feature_request: Lightbulb,
  feedback: MessageSquare,
  general: Info
};

const typeColors = {
  bug: 'bg-red-100 text-red-800',
  feature_request: 'bg-yellow-100 text-yellow-800',
  feedback: 'bg-blue-100 text-blue-800',
  general: 'bg-green-100 text-green-800'
};

const statusColors = {
  open: 'bg-red-100 text-red-800',
  in_progress: 'bg-yellow-100 text-yellow-800',
  resolved: 'bg-green-100 text-green-800',
  closed: 'bg-gray-100 text-gray-800'
};

const statusIcons = {
  open: Circle,
  in_progress: Clock,
  resolved: CheckCircle,
  closed: CheckCircle
};

export const FeedbackManagement: React.FC = () => {
  const [feedbacks, setFeedbacks] = useState<FeedbackData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [expandedRow, setExpandedRow] = useState<string | null>(null);

  useEffect(() => {
    loadFeedbacks();
  }, []);

  const loadFeedbacks = async () => {
    setLoading(true);
    try {
      const data = await feedbackService.getAllFeedback();
      setFeedbacks(data);
    } catch (error) {
      logger.error('Failed to load feedbacks:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredFeedbacks = feedbacks.filter(feedback => {
    const typeMatch = selectedType === 'all' || feedback.type === selectedType;
    const statusMatch = selectedStatus === 'all' || feedback.status === selectedStatus;
    return typeMatch && statusMatch;
  });

  const getTypeIcon = (type: string) => {
    const Icon = typeIcons[type as keyof typeof typeIcons] || Info;
    return Icon;
  };

  const toggleExpand = (id: string) => {
    setExpandedRow(expandedRow === id ? null : id);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>User Feedback Management</CardTitle>
          <CardDescription>
            View and manage all user feedback, bug reports, and feature requests
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Filters */}
          <div className="flex gap-4 mb-6">
            <div className="flex-1">
              <Select value={selectedType} onValueChange={setSelectedType}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="bug">Bug Reports</SelectItem>
                  <SelectItem value="feature_request">Feature Requests</SelectItem>
                  <SelectItem value="feedback">General Feedback</SelectItem>
                  <SelectItem value="general">General Inquiries</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex-1">
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="resolved">Resolved</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={loadFeedbacks} variant="outline">
              Refresh
            </Button>
          </div>

          {/* Feedback Table */}
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : filteredFeedbacks.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              No feedback found
            </div>
          ) : (
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12"></TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredFeedbacks.map((feedback) => {
                    const Icon = getTypeIcon(feedback.type || 'general');
                    const StatusIcon = statusIcons[feedback.status as keyof typeof statusIcons] || Circle;
                    
                    return (
                      <React.Fragment key={feedback.id || 'no-id'}>
                        <TableRow className="cursor-pointer" onClick={() => toggleExpand(String(feedback.id || ''))}>
                          <TableCell>
                            <Icon className="h-5 w-5" />
                          </TableCell>
                          <TableCell>
                            <Badge className={typeColors[feedback.type as keyof typeof typeColors] || 'bg-gray-100 text-gray-800'}>
                              {feedback.type?.replace('_', ' ')}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-medium max-w-xs truncate">
                            {feedback.subject}
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              <div className="text-sm">{feedback.user_email || 'Anonymous'}</div>
                              {feedback.user_type && (
                                <Badge variant="outline" className="text-xs">
                                  {feedback.user_type}
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={feedback.priority === 'high' ? 'destructive' : 'secondary'}>
                              {feedback.priority || 'medium'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge className={statusColors[feedback.status as keyof typeof statusColors] || 'bg-gray-100 text-gray-800'}>
                              <StatusIcon className="h-3 w-3 mr-1" />
                              {feedback.status || 'open'}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {feedback.created_at ? new Date(feedback.created_at).toLocaleDateString() : 'N/A'}
                          </TableCell>
                          <TableCell>
                            {expandedRow === String(feedback.id) ? '−' : '+'}
                          </TableCell>
                        </TableRow>
                        {expandedRow === String(feedback.id) && (
                          <TableRow>
                            <TableCell colSpan={8} className="bg-muted/50">
                              <div className="py-4 space-y-4">
                                <div>
                                  <h4 className="font-semibold mb-2">Description</h4>
                                  <Textarea
                                    value={feedback.description}
                                    readOnly
                                    rows={4}
                                    className="resize-none"
                                  />
                                </div>
                                {feedback.screenshot && (
                                  <div>
                                    <h4 className="font-semibold mb-2">Screenshot</h4>
                                    <img
                                      src={feedback.screenshot}
                                      alt="Screenshot"
                                      className="max-w-md rounded-lg border"
                                    />
                                  </div>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                      </React.Fragment>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}

          {/* Summary Stats */}
          <div className="grid grid-cols-4 gap-4 mt-6 pt-6 border-t">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Total Feedback</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{feedbacks.length}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Open Issues</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">
                  {feedbacks.filter(f => f.status === 'open').length}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">In Progress</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-yellow-600">
                  {feedbacks.filter(f => f.status === 'in_progress').length}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Resolved</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">
                  {feedbacks.filter(f => f.status === 'resolved' || f.status === 'closed').length}
                </div>
              </CardContent>
            </Card>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

