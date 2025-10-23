import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { 
  Calendar, 
  Clock, 
  Plus,
  Edit,
  Trash2,
  Save,
  X,
  AlertCircle,
  Copy,
  Settings,
  Zap
} from 'lucide-react';
import { useToastSimple } from '@/hooks/use-toast-simple';

// Enhanced types for dynamic availability
export interface AvailabilityTemplate {
  id: string;
  name: string;
  description: string;
  pattern: 'weekly' | 'daily' | 'custom';
  timeBlocks: TimeBlock[];
  isDefault: boolean;
}

export interface TimeBlock {
  id: string;
  startTime: string;
  endTime: string;
  type: 'available' | 'unavailable' | 'break';
  title: string;
  notes?: string;
  serviceTypes?: string[]; // Which services this block applies to
  bufferTime?: number; // Minutes before/after appointments
}

export interface RecurringAvailability {
  id: string;
  templateId: string;
  dayOfWeek: number; // 0 = Sunday, 1 = Monday, etc.
  startDate: string;
  endDate?: string;
  isActive: boolean;
  exceptions: AvailabilityException[];
}

export interface AvailabilityException {
  id: string;
  date: string;
  type: 'override' | 'unavailable' | 'additional';
  timeBlocks: TimeBlock[];
  reason?: string;
}

interface AdvancedAvailabilityManagerProps {
  stylistId: number;
  onAvailabilityUpdate?: (availability: any[]) => void;
}

const AdvancedAvailabilityManager: React.FC<AdvancedAvailabilityManagerProps> = ({ 
  stylistId, 
  onAvailabilityUpdate: _onAvailabilityUpdate 
}) => {
  const { showSuccess, showError } = useToastSimple();
  const [templates, setTemplates] = useState<AvailabilityTemplate[]>([]);
  const [recurringAvailability, setRecurringAvailability] = useState<RecurringAvailability[]>([]);
  const [_exceptions, setExceptions] = useState<AvailabilityException[]>([]);
  const [_currentTemplate, setCurrentTemplate] = useState<AvailabilityTemplate | null>(null);
  const [isCreatingTemplate, setIsCreatingTemplate] = useState(false);
  const [_isEditingTemplate, _setIsEditingTemplate] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState<'templates' | 'schedule' | 'exceptions'>('templates');

  // Template form state
  const [templateForm, setTemplateForm] = useState<Partial<AvailabilityTemplate>>({
    name: '',
    description: '',
    pattern: 'weekly',
    timeBlocks: [],
    isDefault: false
  });

  // Time block form state
  const [timeBlockForm, setTimeBlockForm] = useState<Partial<TimeBlock>>({
    startTime: '09:00',
    endTime: '17:00',
    type: 'available',
    title: '',
    notes: '',
    bufferTime: 0
  });

  // Predefined templates
  const defaultTemplates: AvailabilityTemplate[] = [
    {
      id: 'standard-business',
      name: 'Standard Business Hours',
      description: 'Monday to Friday, 9 AM to 5 PM',
      pattern: 'weekly',
      timeBlocks: [
        { id: '1', startTime: '09:00', endTime: '12:00', type: 'available', title: 'Morning Shift' },
        { id: '2', startTime: '12:00', endTime: '13:00', type: 'break', title: 'Lunch Break' },
        { id: '3', startTime: '13:00', endTime: '17:00', type: 'available', title: 'Afternoon Shift' }
      ],
      isDefault: true
    },
    {
      id: 'flexible-hours',
      name: 'Flexible Hours',
      description: 'Monday to Friday, 10 AM to 6 PM with breaks',
      pattern: 'weekly',
      timeBlocks: [
        { id: '1', startTime: '10:00', endTime: '12:00', type: 'available', title: 'Morning' },
        { id: '2', startTime: '12:00', endTime: '13:00', type: 'break', title: 'Lunch' },
        { id: '3', startTime: '13:00', endTime: '15:00', type: 'available', title: 'Afternoon' },
        { id: '4', startTime: '15:00', endTime: '15:30', type: 'break', title: 'Coffee Break' },
        { id: '5', startTime: '15:30', endTime: '18:00', type: 'available', title: 'Evening' }
      ],
      isDefault: true
    },
    {
      id: 'weekend-warrior',
      name: 'Weekend Warrior',
      description: 'Saturday and Sunday availability',
      pattern: 'weekly',
      timeBlocks: [
        { id: '1', startTime: '10:00', endTime: '16:00', type: 'available', title: 'Weekend Hours' }
      ],
      isDefault: true
    }
  ];

  // Load templates and availability
  const loadData = async () => {
    setLoading(true);
    try {
      // Load templates
      const templatesResponse = await fetch(
        `${import.meta.env.VITE_DIRECTUS_URL}/items/availability_templates?filter[stylist_id][_eq]=${stylistId}`,
        {
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (templatesResponse.ok) {
        const templatesData = await templatesResponse.json();
        setTemplates(templatesData.data || []);
      } else {
        // Use default templates if none exist
        setTemplates(defaultTemplates);
      }

      // Load recurring availability
      const recurringResponse = await fetch(
        `${import.meta.env.VITE_DIRECTUS_URL}/items/recurring_availability?filter[stylist_id][_eq]=${stylistId}`,
        {
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (recurringResponse.ok) {
        const recurringData = await recurringResponse.json();
        setRecurringAvailability(recurringData.data || []);
      }

      // Load exceptions
      const exceptionsResponse = await fetch(
        `${import.meta.env.VITE_DIRECTUS_URL}/items/availability_exceptions?filter[stylist_id][_eq]=${stylistId}`,
        {
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (exceptionsResponse.ok) {
        const exceptionsData = await exceptionsResponse.json();
        setExceptions(exceptionsData.data || []);
      }
    } catch (error) {
      console.error('Error loading availability data:', error);
      showError('Failed to load availability data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [stylistId]);

  // Create new template
  const createTemplate = async () => {
    if (!templateForm.name || !templateForm.timeBlocks || templateForm.timeBlocks.length === 0) {
      showError('Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      const templateData = {
        stylist_id: stylistId,
        name: templateForm.name,
        description: templateForm.description,
        pattern: templateForm.pattern,
        time_blocks: templateForm.timeBlocks,
        is_default: templateForm.isDefault || false
      };

      const response = await fetch(
        `${import.meta.env.VITE_DIRECTUS_URL}/items/availability_templates`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(templateData),
        }
      );

      if (response.ok) {
        showSuccess('Template created successfully!');
        setIsCreatingTemplate(false);
        setTemplateForm({
          name: '',
          description: '',
          pattern: 'weekly',
          timeBlocks: [],
          isDefault: false
        });
        loadData();
      } else {
        throw new Error('Failed to create template');
      }
    } catch (error) {
      console.error('Error creating template:', error);
      showError('Failed to create template');
    } finally {
      setLoading(false);
    }
  };

  // Apply template to recurring schedule
  const applyTemplate = async (templateId: string, dayOfWeek: number) => {
    setLoading(true);
    try {
      const template = templates.find(t => t.id === templateId);
      if (!template) return;

      const recurringData = {
        stylist_id: stylistId,
        template_id: templateId,
        day_of_week: dayOfWeek,
        start_date: new Date().toISOString().split('T')[0],
        is_active: true
      };

      const response = await fetch(
        `${import.meta.env.VITE_DIRECTUS_URL}/items/recurring_availability`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(recurringData),
        }
      );

      if (response.ok) {
        showSuccess('Template applied successfully!');
        loadData();
      } else {
        throw new Error('Failed to apply template');
      }
    } catch (error) {
      console.error('Error applying template:', error);
      showError('Failed to apply template');
    } finally {
      setLoading(false);
    }
  };

  // Add time block to template
  const addTimeBlock = () => {
    if (!timeBlockForm.startTime || !timeBlockForm.endTime || !timeBlockForm.title) {
      showError('Please fill in all required fields');
      return;
    }

    const newBlock: TimeBlock = {
      id: Date.now().toString(),
      startTime: timeBlockForm.startTime,
      endTime: timeBlockForm.endTime,
      type: timeBlockForm.type || 'available',
      title: timeBlockForm.title,
      notes: timeBlockForm.notes,
      bufferTime: timeBlockForm.bufferTime || 0
    };

    setTemplateForm(prev => ({
      ...prev,
      timeBlocks: [...(prev.timeBlocks || []), newBlock]
    }));

    setTimeBlockForm({
      startTime: '09:00',
      endTime: '17:00',
      type: 'available',
      title: '',
      notes: '',
      bufferTime: 0
    });
  };

  // Remove time block from template
  const removeTimeBlock = (blockId: string) => {
    setTemplateForm(prev => ({
      ...prev,
      timeBlocks: (prev.timeBlocks || []).filter(block => block.id !== blockId)
    }));
  };

  // Generate availability for a specific date range
  const generateAvailability = async (startDate: string, endDate: string) => {
    setLoading(true);
    try {
      const response = await fetch(
        `${import.meta.env.VITE_DIRECTUS_URL}/api/generate-availability`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            stylistId,
            startDate,
            endDate
          }),
        }
      );

      if (response.ok) {
        showSuccess('Availability generated successfully!');
        loadData();
      } else {
        throw new Error('Failed to generate availability');
      }
    } catch (error) {
      console.error('Error generating availability:', error);
      showError('Failed to generate availability');
    } finally {
      setLoading(false);
    }
  };

  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-display font-bold text-foreground">Advanced Availability Manager</h2>
          <p className="text-muted-foreground">Create templates, set recurring schedules, and manage exceptions</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={() => setIsCreatingTemplate(true)}
            variant="hero"
            size="sm"
            className="flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            New Template
          </Button>
          <Button
            onClick={() => generateAvailability(
              new Date().toISOString().split('T')[0],
              new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
            )}
            variant="outline"
            size="sm"
            className="flex items-center gap-2"
          >
            <Zap className="w-4 h-4" />
            Generate Next 30 Days
          </Button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex space-x-1 bg-strandly-brown/10 p-1 rounded-lg">
        <Button
          onClick={() => setView('templates')}
          variant={view === 'templates' ? 'default' : 'ghost'}
          size="sm"
          className="flex-1"
        >
          <Settings className="w-4 h-4 mr-2" />
          Templates
        </Button>
        <Button
          onClick={() => setView('schedule')}
          variant={view === 'schedule' ? 'default' : 'ghost'}
          size="sm"
          className="flex-1"
        >
          <Calendar className="w-4 h-4 mr-2" />
          Schedule
        </Button>
        <Button
          onClick={() => setView('exceptions')}
          variant={view === 'exceptions' ? 'default' : 'ghost'}
          size="sm"
          className="flex-1"
        >
          <AlertCircle className="w-4 h-4 mr-2" />
          Exceptions
        </Button>
      </div>

      {/* Templates View */}
      {view === 'templates' && (
        <div className="space-y-6">
          {/* Templates Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {templates.map((template) => (
              <Card key={template.id} className="bg-background border-strandly-brown/30 shadow-warm">
                <CardHeader>
                  <CardTitle className="text-lg font-display text-foreground flex items-center justify-between">
                    {template.name}
                    {template.isDefault && (
                      <Badge variant="secondary" className="text-xs">
                        Default
                      </Badge>
                    )}
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">{template.description}</p>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium text-foreground">Time Blocks:</h4>
                    {template.timeBlocks.map((block) => (
                      <div key={block.id} className="flex items-center justify-between p-2 bg-strandly-brown/5 rounded">
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-strandly-brown" />
                          <span className="text-sm">{block.startTime} - {block.endTime}</span>
                        </div>
                        <Badge 
                          variant={block.type === 'available' ? 'default' : 'secondary'}
                          className={`text-xs ${
                            block.type === 'available' 
                              ? 'bg-strandly-brown text-white' 
                              : block.type === 'break'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {block.title}
                        </Badge>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      onClick={() => setCurrentTemplate(template)}
                      variant="outline"
                      size="sm"
                      className="flex-1"
                    >
                      <Edit className="w-4 h-4 mr-2" />
                      Edit
                    </Button>
                    <Button
                      onClick={() => applyTemplate(template.id, 1)} // Apply to Monday as example
                      variant="hero"
                      size="sm"
                      className="flex-1"
                    >
                      <Copy className="w-4 h-4 mr-2" />
                      Apply
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Schedule View */}
      {view === 'schedule' && (
        <div className="space-y-6">
          <Card className="bg-background border-strandly-brown/30 shadow-warm">
            <CardHeader>
              <CardTitle className="text-lg font-display text-foreground">Weekly Schedule</CardTitle>
              <p className="text-sm text-muted-foreground">Apply templates to specific days of the week</p>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {dayNames.map((day, index) => {
                  const daySchedule = recurringAvailability.find(ra => ra.dayOfWeek === index);
                  return (
                    <div key={day} className="p-4 border border-strandly-brown/20 rounded-lg">
                      <h3 className="font-medium text-foreground mb-3">{day}</h3>
                      {daySchedule ? (
                        <div className="space-y-2">
                        <Badge variant="default" className="text-xs bg-strandly-brown text-white">
                          {templates.find(t => t.id === daySchedule.templateId)?.name || 'Template'}
                        </Badge>
                          <p className="text-xs text-muted-foreground">
                            Active since {new Date(daySchedule.startDate).toLocaleDateString()}
                          </p>
                        </div>
                      ) : (
                        <div className="text-center py-4">
                          <p className="text-sm text-muted-foreground mb-2">No schedule set</p>
                          <Button
                            onClick={() => {
                              // Show template selection modal
                              setCurrentTemplate(templates[0]);
                            }}
                            variant="outline"
                            size="sm"
                          >
                            <Plus className="w-4 h-4 mr-2" />
                            Set Schedule
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Exceptions View */}
      {view === 'exceptions' && (
        <div className="space-y-6">
          <Card className="bg-background border-strandly-brown/30 shadow-warm">
            <CardHeader>
              <CardTitle className="text-lg font-display text-foreground">Availability Exceptions</CardTitle>
              <p className="text-sm text-muted-foreground">Override your regular schedule for specific dates</p>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8">
                <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-display text-foreground mb-2">No Exceptions Set</h3>
                <p className="text-muted-foreground mb-4">
                  Add exceptions to override your regular schedule for specific dates
                </p>
                <Button variant="outline" size="sm">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Exception
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Create Template Modal */}
      {isCreatingTemplate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-2xl bg-background border-strandly-brown/30 shadow-warm max-h-[90vh] overflow-y-auto">
            <CardHeader>
              <CardTitle className="text-lg font-display text-foreground">Create Availability Template</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="template-name">Template Name</Label>
                  <Input
                    id="template-name"
                    value={templateForm.name}
                    onChange={(e) => setTemplateForm(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g., Standard Business Hours"
                    className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="template-pattern">Pattern</Label>
                  <select
                    id="template-pattern"
                    value={templateForm.pattern}
                    onChange={(e) => setTemplateForm(prev => ({ ...prev, pattern: e.target.value as any }))}
                    className="w-full p-2 border border-strandly-brown/30 rounded bg-warm-beige focus:border-strandly-brown focus:ring-strandly-brown focus:outline-none"
                  >
                    <option value="weekly">Weekly</option>
                    <option value="daily">Daily</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="template-description">Description</Label>
                <Textarea
                  id="template-description"
                  value={templateForm.description}
                  onChange={(e) => setTemplateForm(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Describe when this template should be used..."
                  className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                />
              </div>

              {/* Time Blocks */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>Time Blocks</Label>
                  <Button
                    onClick={addTimeBlock}
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Add Time Block
                  </Button>
                </div>

                {/* Time Block Form */}
                <div className="p-4 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <div className="space-y-2">
                      <Label>Start Time</Label>
                      <Input
                        type="time"
                        value={timeBlockForm.startTime}
                        onChange={(e) => setTimeBlockForm(prev => ({ ...prev, startTime: e.target.value }))}
                        className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>End Time</Label>
                      <Input
                        type="time"
                        value={timeBlockForm.endTime}
                        onChange={(e) => setTimeBlockForm(prev => ({ ...prev, endTime: e.target.value }))}
                        className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Type</Label>
                      <select
                        value={timeBlockForm.type}
                        onChange={(e) => setTimeBlockForm(prev => ({ ...prev, type: e.target.value as any }))}
                        className="w-full p-2 border border-strandly-brown/30 rounded bg-warm-beige focus:border-strandly-brown focus:ring-strandly-brown focus:outline-none"
                      >
                        <option value="available">Available</option>
                        <option value="unavailable">Unavailable</option>
                        <option value="break">Break</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div className="space-y-2">
                      <Label>Title</Label>
                      <Input
                        value={timeBlockForm.title}
                        onChange={(e) => setTimeBlockForm(prev => ({ ...prev, title: e.target.value }))}
                        placeholder="e.g., Morning Shift"
                        className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Buffer Time (minutes)</Label>
                      <Input
                        type="number"
                        value={timeBlockForm.bufferTime}
                        onChange={(e) => setTimeBlockForm(prev => ({ ...prev, bufferTime: parseInt(e.target.value) || 0 }))}
                        placeholder="0"
                        className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Notes</Label>
                    <Textarea
                      value={timeBlockForm.notes}
                      onChange={(e) => setTimeBlockForm(prev => ({ ...prev, notes: e.target.value }))}
                      placeholder="Additional notes..."
                      className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                    />
                  </div>
                </div>

                {/* Existing Time Blocks */}
                <div className="space-y-2">
                  {templateForm.timeBlocks?.map((block) => (
                    <div key={block.id} className="flex items-center justify-between p-3 bg-background rounded-lg border border-strandly-brown/20">
                      <div className="flex items-center gap-3">
                        <Clock className="w-4 h-4 text-strandly-brown" />
                        <span className="text-sm font-medium">{block.startTime} - {block.endTime}</span>
                        <Badge variant={block.type === 'available' ? 'default' : 'secondary'} className="text-xs">
                          {block.title}
                        </Badge>
                      </div>
                      <Button
                        onClick={() => removeTimeBlock(block.id)}
                        variant="outline"
                        size="sm"
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-2 pt-4">
                <Button
                  onClick={createTemplate}
                  disabled={loading}
                  className="flex-1"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      Create Template
                    </>
                  )}
                </Button>
                <Button
                  onClick={() => {
                    setIsCreatingTemplate(false);
                    setTemplateForm({
                      name: '',
                      description: '',
                      pattern: 'weekly',
                      timeBlocks: [],
                      isDefault: false
                    });
                  }}
                  variant="outline"
                  className="flex-1"
                >
                  <X className="w-4 h-4 mr-2" />
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default AdvancedAvailabilityManager;
