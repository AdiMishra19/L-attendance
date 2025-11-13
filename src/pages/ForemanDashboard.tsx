import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Moon, Sun, LogOut, Plus, Pencil, Trash2 } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useToast } from '@/hooks/use-toast';
import { z } from 'zod';

const entrySchema = z.object({
  description: z.string().min(5, 'Description must be at least 5 characters').max(500),
  hours_worked: z.number().min(0).max(24).optional(),
  location: z.string().max(200).optional(),
  notes: z.string().max(1000).optional(),
  entry_date: z.string(),
});

interface Entry {
  id: string;
  entry_date: string;
  description: string;
  hours_worked: number | null;
  location: string | null;
  notes: string | null;
}

const ForemanDashboard = () => {
  const { user, isForeman, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();

  const [entries, setEntries] = useState<Entry[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    entry_date: new Date().toISOString().split('T')[0],
    description: '',
    hours_worked: '',
    location: '',
    notes: '',
  });

  useEffect(() => {
    if (!loading && (!user || !isForeman)) {
      navigate('/auth');
    }
  }, [user, isForeman, loading, navigate]);

  useEffect(() => {
    if (user) {
      fetchEntries();
    }
  }, [user]);

  const fetchEntries = async () => {
    const { data, error } = await supabase
      .from('entries')
      .select('*')
      .eq('foreman_id', user?.id)
      .order('entry_date', { ascending: false });

    if (!error && data) {
      setEntries(data);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const result = entrySchema.safeParse({
      ...formData,
      hours_worked: formData.hours_worked ? parseFloat(formData.hours_worked) : undefined,
    });

    if (!result.success) {
      toast({
        title: 'Validation Error',
        description: result.error.errors[0].message,
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);

    const entryData = {
      entry_date: formData.entry_date,
      description: formData.description,
      hours_worked: formData.hours_worked ? parseFloat(formData.hours_worked) : null,
      location: formData.location || null,
      notes: formData.notes || null,
      foreman_id: user?.id,
    };

    if (editingId) {
      const { error } = await supabase
        .from('entries')
        .update(entryData)
        .eq('id', editingId);

      if (!error) {
        toast({ title: 'Success', description: 'Entry updated successfully!' });
        setEditingId(null);
      }
    } else {
      const { error } = await supabase
        .from('entries')
        .insert([entryData]);

      if (!error) {
        toast({ title: 'Success', description: 'Entry created successfully!' });
      }
    }

    setFormData({
      entry_date: new Date().toISOString().split('T')[0],
      description: '',
      hours_worked: '',
      location: '',
      notes: '',
    });

    fetchEntries();
    setIsSubmitting(false);
  };

  const handleEdit = (entry: Entry) => {
    setEditingId(entry.id);
    setFormData({
      entry_date: entry.entry_date,
      description: entry.description,
      hours_worked: entry.hours_worked?.toString() || '',
      location: entry.location || '',
      notes: entry.notes || '',
    });
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase
      .from('entries')
      .delete()
      .eq('id', id);

    if (!error) {
      toast({ title: 'Success', description: 'Entry deleted successfully!' });
      fetchEntries();
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (!isForeman) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-foreground">Foreman Dashboard</h1>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            >
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>
            <Button variant="destructive" onClick={signOut}>
              <LogOut className="h-5 w-5 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 space-y-8">
        <Card>
          <CardHeader>
            <CardTitle>{editingId ? 'Edit Entry' : 'Create New Entry'}</CardTitle>
            <CardDescription>
              {editingId ? 'Update your work entry' : 'Add a new work entry for today'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="entry_date">Date</Label>
                  <Input
                    id="entry_date"
                    type="date"
                    value={formData.entry_date}
                    onChange={(e) => setFormData({ ...formData, entry_date: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="hours_worked">Hours Worked</Label>
                  <Input
                    id="hours_worked"
                    type="number"
                    step="0.5"
                    min="0"
                    max="24"
                    placeholder="8.0"
                    value={formData.hours_worked}
                    onChange={(e) => setFormData({ ...formData, hours_worked: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  placeholder="Describe the work completed..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="location">Location</Label>
                <Input
                  id="location"
                  placeholder="Work site location"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Additional Notes</Label>
                <Textarea
                  id="notes"
                  placeholder="Any additional information..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                />
              </div>

              <div className="flex gap-2">
                <Button type="submit" disabled={isSubmitting}>
                  {editingId ? 'Update Entry' : 'Create Entry'}
                </Button>
                {editingId && (
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => {
                      setEditingId(null);
                      setFormData({
                        entry_date: new Date().toISOString().split('T')[0],
                        description: '',
                        hours_worked: '',
                        location: '',
                        notes: '',
                      });
                    }}
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>My Entries</CardTitle>
            <CardDescription>View and manage your submitted entries</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {entries.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">No entries yet. Create your first entry above!</p>
              ) : (
                entries.map((entry) => (
                  <Card key={entry.id}>
                    <CardHeader>
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-lg">{entry.entry_date}</CardTitle>
                          <CardDescription>{entry.location || 'No location specified'}</CardDescription>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => handleEdit(entry)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="destructive"
                            size="icon"
                            onClick={() => handleDelete(entry.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <p className="text-sm text-foreground">{entry.description}</p>
                      {entry.hours_worked && (
                        <p className="text-sm text-muted-foreground">Hours: {entry.hours_worked}</p>
                      )}
                      {entry.notes && (
                        <p className="text-sm text-muted-foreground">Notes: {entry.notes}</p>
                      )}
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default ForemanDashboard;