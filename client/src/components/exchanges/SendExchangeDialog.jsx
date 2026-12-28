import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormLabel,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import { createExchangeRequest } from '../../services/exchange.service';
import { fetchMyProfile } from '../../services/user.service';
import { fetchSkills } from '../../services/skill.service';

function SendExchangeDialog({ open, onClose, targetUser, defaultType = 'mutual', onSent }) {
  const [requestType, setRequestType] = useState(defaultType);
  const [myTeachingSkills, setMyTeachingSkills] = useState([]);
  const [allSkills, setAllSkills] = useState([]);
  const [requestedSkillId, setRequestedSkillId] = useState('');
  const [offeredSkillId, setOfferedSkillId] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const targetTeachSkills = targetUser?.skillsToTeach || [];

  useEffect(() => {
    if (!open || !targetUser) return;
    setError('');
    setRequestType(defaultType);
    setMessage('');

    Promise.all([fetchMyProfile(), fetchSkills({ limit: 200 })])
      .then(([meRes, skillRes]) => {
        const myTeach = meRes.data.user.skillsToTeach || [];
        const catalog = skillRes.data.skills || [];
        setMyTeachingSkills(myTeach);
        setAllSkills(catalog);

        const preferredTarget = targetTeachSkills[0]?._id || catalog[0]?._id || '';
        setRequestedSkillId(preferredTarget);
        setOfferedSkillId(myTeach[0]?._id || '');
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, targetUser?._id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!requestedSkillId) {
      setError('Please select a skill you want to learn.');
      return;
    }

    if (requestType === 'mutual' && !offeredSkillId) {
      setError('Please select a skill you can teach, or switch to One-Way request.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await createExchangeRequest({
        receiverId: targetUser._id,
        requestType,
        requestedSkillId,
        offeredSkillId: requestType === 'mutual' ? offeredSkillId : null,
        message: message.trim(),
      });
      if (onSent) onSent(res.data.exchange);
      onClose();
    } catch (err) {
      setError(err.friendlyMessage || 'Could not send exchange request.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!targetUser) return null;

  const learnOptions = targetTeachSkills.length > 0 ? targetTeachSkills : allSkills;
  const offerOptions = myTeachingSkills.length > 0 ? myTeachingSkills : allSkills;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <Box component="form" onSubmit={handleSubmit}>
        <DialogTitle>Send Exchange Request to {targetUser.fullName}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} mt={1}>
            {error ? <Alert severity="error">{error}</Alert> : null}

            <FormControl fullWidth>
              <FormLabel sx={{ mb: 1, fontSize: '0.875rem', fontWeight: 600 }}>
                Exchange Type
              </FormLabel>
              <ToggleButtonGroup
                exclusive
                fullWidth
                color="primary"
                value={requestType}
                onChange={(_, val) => {
                  if (val) setRequestType(val);
                }}
              >
                <ToggleButton value="mutual">Mutual Skill Exchange</ToggleButton>
                <ToggleButton value="one-way">One-Way Request</ToggleButton>
              </ToggleButtonGroup>
            </FormControl>

            <FormControl fullWidth required>
              <InputLabel id="ex-learn-label">Skill I want to learn</InputLabel>
              <Select
                labelId="ex-learn-label"
                label="Skill I want to learn"
                value={requestedSkillId}
                onChange={(e) => setRequestedSkillId(e.target.value)}
              >
                {learnOptions.map((s) => (
                  <MenuItem key={s._id} value={s._id}>
                    {s.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {requestType === 'mutual' ? (
              <FormControl fullWidth required>
                <InputLabel id="ex-offer-label">Skill I can teach in return</InputLabel>
                <Select
                  labelId="ex-offer-label"
                  label="Skill I can teach in return"
                  value={offeredSkillId}
                  onChange={(e) => setOfferedSkillId(e.target.value)}
                >
                  {offerOptions.map((s) => (
                    <MenuItem key={s._id} value={s._id}>
                      {s.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            ) : null}

            <TextField
              label="Intro message (optional)"
              multiline
              rows={3}
              fullWidth
              inputProps={{ maxLength: 400 }}
              placeholder="Say hello and share what you'd love to learn or schedule..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />

            <Typography variant="caption" color="text.secondary">
              Once an exchange request is accepted, it cannot be cancelled by users directly. Chat
              will unlock immediately after acceptance.
            </Typography>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, pt: 1 }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            type="submit"
            variant="contained"
            startIcon={<SendRoundedIcon />}
            disabled={submitting}
          >
            {submitting ? 'Sending...' : 'Send Request'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

export default SendExchangeDialog;
