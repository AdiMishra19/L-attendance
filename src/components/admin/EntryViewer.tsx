import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface Entry {
  id: string;
  entry_date: string;
  description: string;
  hours_worked: number | null;
  location: string | null;
  notes: string | null;
  profiles: {
    full_name: string;
    email: string;
  };
}

interface Foreman {
  id: string;
  full_name: string;
  email: string;
}

const EntryViewer = () => {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [foremen, setForemen] = useState<Foreman[]>([]);
  const [selectedForeman, setSelectedForeman] = useState<string>('all');
  const [selectedDate, setSelectedDate] = useState<string>('');

  useEffect(() => {
    fetchForemen();
    fetchEntries();
  }, []);

  useEffect(() => {
    fetchEntries();
  }, [selectedForeman, selectedDate]);

  const fetchForemen = async () => {
    const { data: rolesData } = await supabase
      .from('user_roles')
      .select('user_id')
      .eq('role', 'foreman');

    if (!rolesData) return;

    const userIds = rolesData.map(r => r.user_id);

    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, email')
      .in('id', userIds);

    if (!error && data) {
      setForemen(data);
    }
  };

  const fetchEntries = async () => {
    let query = supabase
      .from('entries')
      .select('id, entry_date, description, hours_worked, location, notes, foreman_id')
      .order('entry_date', { ascending: false });

    if (selectedForeman !== 'all') {
      query = query.eq('foreman_id', selectedForeman);
    }

    if (selectedDate) {
      query = query.eq('entry_date', selectedDate);
    }

    const { data: entriesData, error } = await query;

    if (error || !entriesData) return;

    const enrichedEntries = await Promise.all(
      entriesData.map(async (entry) => {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('full_name, email')
          .eq('id', entry.foreman_id)
          .single();

        return {
          ...entry,
          profiles: profileData || { full_name: 'Unknown', email: 'unknown@example.com' },
        };
      })
    );

    setEntries(enrichedEntries);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>View Entries</CardTitle>
        <CardDescription>Filter and view all foreman entries</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Filter by Foreman</Label>
            <Select value={selectedForeman} onValueChange={setSelectedForeman}>
              <SelectTrigger>
                <SelectValue placeholder="Select foreman" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Foremen</SelectItem>
                {foremen.map((foreman) => (
                  <SelectItem key={foreman.id} value={foreman.id}>
                    {foreman.full_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Filter by Date</Label>
            <Input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </div>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Foreman</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Hours</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Notes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground">
                    No entries found
                  </TableCell>
                </TableRow>
              ) : (
                entries.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell>{entry.entry_date}</TableCell>
                    <TableCell>{entry.profiles.full_name}</TableCell>
                    <TableCell className="max-w-xs truncate">{entry.description}</TableCell>
                    <TableCell>{entry.hours_worked || '-'}</TableCell>
                    <TableCell>{entry.location || '-'}</TableCell>
                    <TableCell className="max-w-xs truncate">{entry.notes || '-'}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
};

export default EntryViewer;