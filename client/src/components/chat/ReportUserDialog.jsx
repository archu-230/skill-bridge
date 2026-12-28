import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import FlagRoundedIcon from '@mui/icons-material/FlagRounded';
import { reportUser } from '../../services/safety.service';

const REASONS = [
  { value: 'spam', label: 'Spam or unwanted messages' },
  { value: 'harassment', label: 'Harassment or abusive behavior' },
  { value: 'inappropriate_content', label: 'Inappropriate content' },
  { value: 'scam', label: 'Suspected scam or fraud' },
  { value: 'other', label: 'Other issue' },
];

function ReportUserDialog({ open, onClose, targetUser, conversationId, onReported }) {
  const [reason, setReason] = useState('spam');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await reportUser({
        reportedUserId: targetUser._id,
        conversationId: conversationId || null,
        reason,
        description: description.trim(),
      });
      setDescription('');
      setReason('spam');
      if (onReported) onReported();
      onClose();
    } catch (err) {
      setError(err.friendlyMessage || 'Could not submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!targetUser) return null;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <Box component="form" onSubmit={handleSubmit}>
        <DialogTitle>Report {targetUser.fullName}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            {error ? <Alert severity="error">{error}</Alert> : null}
            <Typography variant="body2" color="text.secondary">
              Reports are reviewed privately by Skill Bridge administrators.
            </Typography>
            <FormControl fullWidth required>
              <InputLabel id="report-reason-label">Reason</InputLabel>
              <Select
                labelId="report-reason-label"
                label="Reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              >
                {REASONS.map((r) => (
                  <MenuItem key={r.value} value={r.value}>
                    {r.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              label="Details (optional)"
              multiline
              rows={3}
              fullWidth
              inputProps={{ maxLength: 500 }}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, pt: 1 }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            type="submit"
            variant="contained"
            color="error"
            startIcon={<FlagRoundedIcon />}
            disabled={submitting}
          >
            {submitting ? 'Submitting...' : 'Submit Report'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

export default ReportUserDialog;
