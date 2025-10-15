import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Star, 
  ThumbsUp, 
  MessageCircle, 
  User,
  Search,
  Reply,
  Flag,
  MoreVertical
} from 'lucide-react';
import { useStylistData } from '@/hooks/useStylistData';
import { useReviews } from '@/hooks/useReviews';

// interface Review {
//   id: string;
//   client_name: string;
//   client_avatar?: string;
//   rating: number;
//   title: string;
//   comment: string;
//   service_name: string;
//   booking_date: string;
//   created_at: string;
//   is_verified: boolean;
//   helpful_count: number;
//   response?: string;
//   response_date?: string;
//   status: 'published' | 'pending' | 'flagged';
// }

const ReviewsManagement: React.FC = () => {
  const { stylistData } = useStylistData();
  const [filter, setFilter] = useState<'all' | 'published' | 'pending' | 'flagged'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  // Use the custom hook for real data
  const {
    reviews = [],
    loading,
    addReviewResponse,
    flagReview,
    stats,
    ratingDistribution
  } = useReviews(stylistData?.stylist.id || 0);

  const filteredReviews = reviews.filter(review => {
    const matchesFilter = filter === 'all' || review.status === filter;
    const matchesSearch = review.client_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         review.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         review.comment.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const getRatingStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`w-4 h-4 ${
          i < rating ? 'text-yellow-400 fill-current' : 'text-gray-300'
        }`}
      />
    ));
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'published': return 'bg-green-100 text-green-800 border-green-200';
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'flagged': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const handleReply = async (reviewId: string) => {
    if (!replyText.trim()) return;
    await addReviewResponse(reviewId, replyText);
    setReplyingTo(null);
    setReplyText('');
  };

  const handleFlagReview = async (reviewId: string) => {
    await flagReview(reviewId);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };


  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-strandly-brown border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading reviews...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-display font-bold text-foreground">Reviews Management</h2>
          <p className="text-muted-foreground">Manage client reviews and respond to feedback</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-background border-strandly-brown/30 shadow-warm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Average Rating</p>
                <p className="text-2xl font-bold text-foreground">{stats.averageRating.toFixed(1)}</p>
              </div>
              <Star className="w-8 h-8 text-yellow-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-background border-strandly-brown/30 shadow-warm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Reviews</p>
                <p className="text-2xl font-bold text-foreground">{stats.total}</p>
              </div>
              <MessageCircle className="w-8 h-8 text-strandly-brown" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-background border-strandly-brown/30 shadow-warm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Pending</p>
                <p className="text-2xl font-bold text-yellow-600">{stats.pending}</p>
              </div>
              <MessageCircle className="w-8 h-8 text-yellow-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-background border-strandly-brown/30 shadow-warm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Replied</p>
                <p className="text-2xl font-bold text-green-600">{stats.replied}</p>
              </div>
              <Reply className="w-8 h-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Rating Distribution */}
      <Card className="bg-background border-strandly-brown/30 shadow-warm">
        <CardHeader>
          <CardTitle className="text-lg font-display">Rating Distribution</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {ratingDistribution.map(({ rating, count, percentage }) => (
              <div key={rating} className="flex items-center gap-3">
                <div className="flex items-center gap-1 w-16">
                  <span className="text-sm font-medium">{rating}</span>
                  <Star className="w-4 h-4 text-yellow-400 fill-current" />
                </div>
                <div className="flex-1 bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-strandly-brown h-2 rounded-full transition-all duration-300"
                    style={{ width: `${percentage}%` }}
                  ></div>
                </div>
                <span className="text-sm text-muted-foreground w-12 text-right">
                  {count}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Filters and Search */}
      <Card className="bg-background border-strandly-brown/30 shadow-warm">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search reviews..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-strandly-brown/30 rounded-lg focus:ring-2 focus:ring-strandly-brown focus:border-transparent"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Tabs value={filter} onValueChange={(value) => setFilter(value as any)}>
                <TabsList className="bg-strandly-brown/10">
                  <TabsTrigger value="all">All</TabsTrigger>
                  <TabsTrigger value="published">Published</TabsTrigger>
                  <TabsTrigger value="pending">Pending</TabsTrigger>
                  <TabsTrigger value="flagged">Flagged</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Reviews List */}
      <div className="space-y-4">
        {filteredReviews.length === 0 ? (
          <Card className="bg-background border-strandly-brown/30 shadow-warm">
            <CardContent className="py-12">
              <div className="text-center">
                <MessageCircle className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-display text-foreground mb-2">No Reviews Found</h3>
                <p className="text-muted-foreground">
                  {searchTerm || filter !== 'all' 
                    ? 'No reviews match your current filters.' 
                    : 'You don\'t have any reviews yet. Complete some bookings to start receiving feedback!'}
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          filteredReviews.map((review) => (
            <Card key={review.id} className="bg-background border-strandly-brown/30 shadow-warm">
              <CardContent className="p-6">
                <div className="space-y-4">
                  {/* Review Header */}
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 bg-strandly-brown/10 rounded-full flex items-center justify-center">
                        <User className="w-5 h-5 text-strandly-brown" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-foreground">{review.client_name}</h3>
                          {review.is_verified && (
                            <Badge className="bg-blue-100 text-blue-800 border-blue-200 text-xs">
                              Verified
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex">
                            {getRatingStars(review.rating)}
                          </div>
                          <span className="text-sm text-muted-foreground">
                            {formatDate(review.created_at)}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={`${getStatusColor(review.status)} flex items-center gap-1`}>
                        {review.status.charAt(0).toUpperCase() + review.status.slice(1)}
                      </Badge>
                      <Button size="sm" variant="outline">
                        <MoreVertical className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Review Content */}
                  <div>
                    <h4 className="font-semibold text-foreground mb-2">{review.title}</h4>
                    <p className="text-muted-foreground mb-3">{review.comment}</p>
                    <div className="text-sm text-muted-foreground">
                      <span className="font-medium">Service:</span> {review.service_name} • 
                      <span className="font-medium ml-2">Booking Date:</span> {formatDate(review.booking_date)}
                    </div>
                  </div>

                  {/* Review Response */}
                  {review.response && (
                    <div className="bg-strandly-brown/5 rounded-lg p-4 border-l-4 border-strandly-brown">
                      <div className="flex items-center gap-2 mb-2">
                        <Reply className="w-4 h-4 text-strandly-brown" />
                        <span className="text-sm font-medium text-foreground">Your Response</span>
                        <span className="text-xs text-muted-foreground">
                          {review.response_date && formatDate(review.response_date)}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">{review.response}</p>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-strandly-brown/20">
                    {!review.response && review.status === 'published' && (
                      <Button
                        onClick={() => setReplyingTo(review.id)}
                        size="sm"
                        className="bg-strandly-brown hover:bg-strandly-brown/90 text-white"
                      >
                        <Reply className="w-4 h-4 mr-2" />
                        Reply
                      </Button>
                    )}
                    {review.status !== 'flagged' && (
                      <Button
                        onClick={() => handleFlagReview(review.id)}
                        size="sm"
                        variant="outline"
                        className="border-red-300 text-red-600 hover:bg-red-50"
                      >
                        <Flag className="w-4 h-4 mr-2" />
                        Flag
                      </Button>
                    )}
                    <Button size="sm" variant="outline">
                      <ThumbsUp className="w-4 h-4 mr-2" />
                      Helpful ({review.helpful_count})
                    </Button>
                  </div>

                  {/* Reply Form */}
                  {replyingTo === review.id && (
                    <div className="bg-gray-50 rounded-lg p-4">
                      <textarea
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Write your response..."
                        className="w-full p-3 border border-strandly-brown/30 rounded-lg focus:ring-2 focus:ring-strandly-brown focus:border-transparent resize-none"
                        rows={3}
                      />
                      <div className="flex justify-end gap-2 mt-3">
                        <Button
                          onClick={() => {
                            setReplyingTo(null);
                            setReplyText('');
                          }}
                          size="sm"
                          variant="outline"
                        >
                          Cancel
                        </Button>
                        <Button
                          onClick={() => handleReply(review.id)}
                          size="sm"
                          className="bg-strandly-brown hover:bg-strandly-brown/90 text-white"
                          disabled={!replyText.trim()}
                        >
                          Post Reply
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

export default ReviewsManagement;