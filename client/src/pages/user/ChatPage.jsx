import { useCallback, useEffect, useRef, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Avatar,
  Badge,
  Box,
  Button,
  Card,
  Chip,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid2 as Grid,
  IconButton,
  List,
  ListItemAvatar,
  ListItemButton,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import ImageRoundedIcon from '@mui/icons-material/ImageRounded';
import MicRoundedIcon from '@mui/icons-material/MicRounded';
import StopRoundedIcon from '@mui/icons-material/StopRounded';
import MoreVertRoundedIcon from '@mui/icons-material/MoreVertRounded';
import BlockRoundedIcon from '@mui/icons-material/BlockRounded';
import FlagRoundedIcon from '@mui/icons-material/FlagRounded';
import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded';
import LoadingScreen from '../../components/common/LoadingScreen';
import ReportUserDialog from '../../components/chat/ReportUserDialog';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import {
  fetchConversations,
  fetchMessages,
  sendImageMessage,
  sendTextMessage,
  sendVoiceMessage,
} from '../../services/chat.service';
import { blockUser, unblockUser } from '../../services/safety.service';
import { resolveAssetUrl } from '../../utils/media';

function ChatPage() {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket, isConnected } = useSocket();

  const [loadingList, setLoadingList] = useState(true);
  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);

  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [typingUser, setTypingUser] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  // Voice recording state
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerRef = useRef(null);
  const recordStartRef = useRef(0);

  // Menus & dialogs
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [blockDialogOpen, setBlockDialogOpen] = useState(false);
  const [reportDialogOpen, setReportDialogOpen] = useState(false);

  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadConversations = useCallback(async () => {
    try {
      const res = await fetchConversations();
      const list = res.data.conversations || [];
      setConversations(list);
      return list;
    } catch (err) {
      setFeedback({ type: 'error', message: err.friendlyMessage || 'Could not load chats.' });
      return [];
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    loadConversations().then((list) => {
      if (!conversationId && list.length > 0) {
        navigate(`/chat/${list[0]._id}`, { replace: true });
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!conversationId) {
      setActiveConv(null);
      setMessages([]);
      return;
    }
    let active = true;
    setLoadingMessages(true);
    setTypingUser(false);

    fetchMessages(conversationId)
      .then((res) => {
        if (!active) return;
        setActiveConv(res.data.conversation);
        setMessages(res.data.messages || []);
        setConversations((prev) =>
          prev.map((c) => (c._id === conversationId ? { ...c, unreadCount: 0 } : c))
        );
        setTimeout(scrollToBottom, 50);
      })
      .catch((err) => {
        if (active) {
          setFeedback({ type: 'error', message: err.friendlyMessage || 'Could not open conversation.' });
        }
      })
      .finally(() => {
        if (active) setLoadingMessages(false);
      });

    return () => {
      active = false;
    };
  }, [conversationId]);

  // Socket.IO room subscription & real-time events
  useEffect(() => {
    if (!socket || !conversationId) return;
    socket.emit('conversation:join', conversationId);

    const handleNewMessage = (msg) => {
      if (msg.conversation !== conversationId) return;
      setMessages((prev) => {
        if (prev.some((m) => m._id === msg._id)) return prev;
        return [...prev, msg];
      });
      setTimeout(scrollToBottom, 40);
    };

    const handleTyping = ({ conversationId: cid, userId: uid, isTyping }) => {
      if (cid === conversationId && uid !== user?._id) {
        setTypingUser(Boolean(isTyping));
      }
    };

    socket.on('message:new', handleNewMessage);
    socket.on('typing:update', handleTyping);

    return () => {
      socket.emit('conversation:leave', conversationId);
      socket.off('message:new', handleNewMessage);
      socket.off('typing:update', handleTyping);
    };
  }, [socket, conversationId, user?._id]);

  // Refresh conversation previews when any message arrives
  useEffect(() => {
    if (!socket) return;
    const onConvUpdated = () => {
      loadConversations();
    };
    socket.on('conversation:updated', onConvUpdated);
    return () => {
      socket.off('conversation:updated', onConvUpdated);
    };
  }, [socket, loadConversations]);

  useEffect(() => {
    return () => {
      clearInterval(timerRef.current);
      clearTimeout(typingTimeoutRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const handleTextChange = (value) => {
    setText(value);
    if (!socket || !conversationId) return;
    socket.emit('typing:start', { conversationId });
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('typing:stop', { conversationId });
    }, 1500);
  };

  const handleSendText = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || !conversationId) return;
    setSending(true);
    setFeedback({ type: '', message: '' });
    try {
      const res = await sendTextMessage(conversationId, trimmed);
      setText('');
      setMessages((prev) =>
        prev.some((m) => m._id === res.data.message._id) ? prev : [...prev, res.data.message]
      );
      if (socket) socket.emit('typing:stop', { conversationId });
      setTimeout(scrollToBottom, 40);
      loadConversations();
    } catch (err) {
      setFeedback({ type: 'error', message: err.friendlyMessage || 'Could not send message.' });
    } finally {
      setSending(false);
    }
  };

  const handleSendImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !conversationId) return;
    setSending(true);
    setFeedback({ type: '', message: '' });
    try {
      const res = await sendImageMessage(conversationId, file);
      setMessages((prev) =>
        prev.some((m) => m._id === res.data.message._id) ? prev : [...prev, res.data.message]
      );
      setTimeout(scrollToBottom, 40);
      loadConversations();
    } catch (err) {
      setFeedback({ type: 'error', message: err.friendlyMessage || 'Could not send image.' });
    } finally {
      setSending(false);
      e.target.value = '';
    }
  };

  const startRecording = async () => {
    setFeedback({ type: '', message: '' });
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setFeedback({
        type: 'error',
        message: 'Voice recording is not supported in this browser.',
      });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recordStartRef.current = Date.now();
      setRecordSeconds(0);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        clearInterval(timerRef.current);
        stream.getTracks().forEach((track) => track.stop());
        const duration = Math.max(1, (Date.now() - recordStartRef.current) / 1000);
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size < 200) return;

        setSending(true);
        try {
          const res = await sendVoiceMessage(conversationId, blob, duration);
          setMessages((prev) =>
            prev.some((m) => m._id === res.data.message._id) ? prev : [...prev, res.data.message]
          );
          setTimeout(scrollToBottom, 40);
          loadConversations();
        } catch (err) {
          setFeedback({
            type: 'error',
            message: err.friendlyMessage || 'Could not upload voice message.',
          });
        } finally {
          setSending(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      timerRef.current = setInterval(() => {
        setRecordSeconds(Math.floor((Date.now() - recordStartRef.current) / 1000));
      }, 1000);
    } catch {
      setFeedback({
        type: 'error',
        message: 'Microphone permission denied. Please allow microphone access to record voice notes.',
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  };

  const handleToggleBlock = async () => {
    if (!activeConv?.otherUser) return;
    setBlockDialogOpen(false);
    setMenuAnchor(null);
    try {
      if (activeConv.blockedByMe) {
        await unblockUser(activeConv.otherUser._id);
        setActiveConv((prev) => ({ ...prev, blockedByMe: false }));
        setFeedback({ type: 'success', message: `${activeConv.otherUser.fullName} has been unblocked.` });
      } else {
        await blockUser(activeConv.otherUser._id);
        setActiveConv((prev) => ({ ...prev, blockedByMe: true }));
        setFeedback({ type: 'info', message: `${activeConv.otherUser.fullName} has been blocked.` });
      }
      loadConversations();
    } catch (err) {
      setFeedback({ type: 'error', message: err.friendlyMessage || 'Action failed.' });
    }
  };

  if (loadingList) return <LoadingScreen message="Loading conversations..." />;

  const isBlocked = Boolean(activeConv?.blockedByMe || activeConv?.blockedByOther);

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2.5}>
        <Box>
          <Typography variant="h4">Messages</Typography>
          <Typography variant="body2" color="text.secondary">
            Real-time chat is enabled exclusively for accepted skill exchanges.
          </Typography>
        </Box>
        <Chip
          label={isConnected ? 'Live' : 'Connecting...'}
          color={isConnected ? 'success' : 'default'}
          size="small"
          variant={isConnected ? 'filled' : 'outlined'}
        />
      </Stack>

      {feedback.message ? (
        <Alert
          severity={feedback.type || 'info'}
          sx={{ mb: 2 }}
          onClose={() => setFeedback({ type: '', message: '' })}
        >
          {feedback.message}
        </Alert>
      ) : null}

      {conversations.length === 0 ? (
        <Card sx={{ p: 6, textAlign: 'center' }}>
          <ChatBubbleOutlineRoundedIcon color="primary" sx={{ fontSize: 52, mb: 1.5 }} />
          <Typography variant="h6" gutterBottom>
            No conversations yet
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={3}>
            Accept a skill exchange request (or have one accepted) to unlock real-time chat.
          </Typography>
          <Button component={RouterLink} to="/exchanges" variant="contained">
            Go to Exchange Requests
          </Button>
        </Card>
      ) : (
        <Card sx={{ overflow: 'hidden', minHeight: 540 }}>
          <Grid container sx={{ minHeight: 540 }}>
            {/* Conversation List */}
            <Grid
              size={{ xs: 12, md: 4 }}
              sx={{
                borderRight: { md: '1px solid' },
                borderBottom: { xs: '1px solid', md: 'none' },
                borderColor: 'divider',
                maxHeight: { xs: 240, md: 640 },
                overflowY: 'auto',
              }}
            >
              <List disablePadding>
                {conversations.map((conv) => {
                  const selected = conv._id === conversationId;
                  return (
                    <ListItemButton
                      key={conv._id}
                      selected={selected}
                      onClick={() => navigate(`/chat/${conv._id}`)}
                      sx={{
                        py: 1.75,
                        px: 2,
                        borderBottom: '1px solid #F0F2F9',
                        bgcolor: selected ? 'rgba(91,75,255,0.08)' : 'transparent',
                      }}
                    >
                      <ListItemAvatar>
                        <Badge color="secondary" badgeContent={conv.unreadCount} max={99}>
                          <Avatar
                            src={resolveAssetUrl(conv.otherUser?.profilePicture?.url)}
                            alt={conv.otherUser?.fullName}
                            sx={{ bgcolor: 'primary.main' }}
                          >
                            {conv.otherUser?.fullName?.charAt(0)?.toUpperCase()}
                          </Avatar>
                        </Badge>
                      </ListItemAvatar>
                      <ListItemText
                        primary={
                          <Typography fontWeight={700} noWrap>
                            {conv.otherUser?.fullName || 'User'}
                          </Typography>
                        }
                        secondary={
                          <Typography variant="caption" color="text.secondary" noWrap display="block">
                            {conv.lastMessage?.text || 'Start your skill exchange conversation!'}
                          </Typography>
                        }
                      />
                    </ListItemButton>
                  );
                })}
              </List>
            </Grid>

            {/* Active Chat Window */}
            <Grid size={{ xs: 12, md: 8 }} sx={{ display: 'flex', flexDirection: 'column', height: 640 }}>
              {activeConv ? (
                <>
                  {/* Header */}
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    sx={{ px: 2.5, py: 1.75, borderBottom: '1px solid', borderColor: 'divider' }}
                  >
                    <Stack
                      component={RouterLink}
                      to={`/users/${activeConv.otherUser?._id}`}
                      direction="row"
                      spacing={1.5}
                      alignItems="center"
                      sx={{ minWidth: 0 }}
                    >
                      <Avatar
                        src={resolveAssetUrl(activeConv.otherUser?.profilePicture?.url)}
                        alt={activeConv.otherUser?.fullName}
                        sx={{ bgcolor: 'primary.main' }}
                      >
                        {activeConv.otherUser?.fullName?.charAt(0)?.toUpperCase()}
                      </Avatar>
                      <Box minWidth={0}>
                        <Typography fontWeight={700} noWrap>
                          {activeConv.otherUser?.fullName}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" noWrap display="block">
                          {typingUser
                            ? 'Typing...'
                            : activeConv.exchangeRequest?.requestedSkill?.name
                            ? `Exchange: ${
                                activeConv.exchangeRequest?.offeredSkill?.name
                                  ? `${activeConv.exchangeRequest.offeredSkill.name} ⇄ `
                                  : ''
                              }${activeConv.exchangeRequest.requestedSkill.name}`
                            : 'Accepted Exchange'}
                        </Typography>
                      </Box>
                    </Stack>

                    <IconButton
                      onClick={(e) => setMenuAnchor(e.currentTarget)}
                      aria-label="Conversation options"
                    >
                      <MoreVertRoundedIcon />
                    </IconButton>
                    <Menu
                      anchorEl={menuAnchor}
                      open={Boolean(menuAnchor)}
                      onClose={() => setMenuAnchor(null)}
                    >
                      <MenuItem
                        onClick={() => {
                          setMenuAnchor(null);
                          setBlockDialogOpen(true);
                        }}
                      >
                        <BlockRoundedIcon fontSize="small" sx={{ mr: 1.25 }} />
                        {activeConv.blockedByMe ? 'Unblock User' : 'Block User'}
                      </MenuItem>
                      <MenuItem
                        onClick={() => {
                          setMenuAnchor(null);
                          setReportDialogOpen(true);
                        }}
                        sx={{ color: 'error.main' }}
                      >
                        <FlagRoundedIcon fontSize="small" sx={{ mr: 1.25 }} />
                        Report User
                      </MenuItem>
                    </Menu>
                  </Stack>

                  {/* Messages Feed */}
                  <Box
                    sx={{
                      flex: 1,
                      overflowY: 'auto',
                      p: 2.5,
                      bgcolor: '#F8F9FD',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 1.5,
                    }}
                  >
                    {loadingMessages ? (
                      <LoadingScreen message="Loading messages..." />
                    ) : messages.length === 0 ? (
                      <Box textAlign="center" my="auto" color="text.secondary">
                        <Typography variant="body2">
                          Say hello to {activeConv.otherUser?.fullName} and plan your first session!
                        </Typography>
                      </Box>
                    ) : (
                      messages.map((msg) => {
                        const mine = msg.sender?._id === user?._id || msg.sender === user?._id;
                        const timeLabel = new Date(msg.createdAt).toLocaleTimeString('en-IN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        });
                        return (
                          <Box
                            key={msg._id}
                            sx={{
                              alignSelf: mine ? 'flex-end' : 'flex-start',
                              maxWidth: { xs: '85%', sm: '70%' },
                            }}
                          >
                            <Box
                              sx={{
                                p: msg.type === 'image' ? 1 : 1.5,
                                borderRadius: 3,
                                bgcolor: mine ? 'primary.main' : '#FFFFFF',
                                color: mine ? '#FFFFFF' : 'text.primary',
                                border: mine ? 'none' : '1px solid #E6E9F4',
                                boxShadow: '0 4px 12px rgba(26,26,46,0.04)',
                              }}
                            >
                              {msg.type === 'image' ? (
                                <Box>
                                  <Box
                                    component="a"
                                    href={resolveAssetUrl(msg.media?.url)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                  >
                                    <Box
                                      component="img"
                                      src={resolveAssetUrl(msg.media?.url)}
                                      alt="Shared image"
                                      sx={{
                                        maxWidth: '100%',
                                        maxHeight: 260,
                                        borderRadius: 2,
                                        display: 'block',
                                      }}
                                    />
                                  </Box>
                                  {msg.text ? (
                                    <Typography variant="body2" mt={0.75} px={0.5}>
                                      {msg.text}
                                    </Typography>
                                  ) : null}
                                </Box>
                              ) : msg.type === 'voice' ? (
                                <Stack spacing={0.5}>
                                  <audio
                                    controls
                                    src={resolveAssetUrl(msg.media?.url)}
                                    style={{ maxWidth: '100%', height: 36 }}
                                  />
                                  {msg.media?.durationSeconds > 0 ? (
                                    <Typography variant="caption" sx={{ opacity: 0.85 }}>
                                      Voice note ({Math.round(msg.media.durationSeconds)}s)
                                    </Typography>
                                  ) : null}
                                </Stack>
                              ) : (
                                <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                                  {msg.text}
                                </Typography>
                              )}
                            </Box>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              sx={{
                                display: 'block',
                                mt: 0.3,
                                textAlign: mine ? 'right' : 'left',
                                fontSize: '0.68rem',
                              }}
                            >
                              {timeLabel}
                            </Typography>
                          </Box>
                        );
                      })
                    )}
                    <Box ref={messagesEndRef} />
                  </Box>

                  <Divider />

                  {/* Composer */}
                  {isBlocked ? (
                    <Box sx={{ p: 2, bgcolor: '#FFF5F7', textAlign: 'center' }}>
                      <Typography variant="body2" color="error.main">
                        {activeConv.blockedByMe
                          ? 'You blocked this user. Unblock them from the menu to resume messaging.'
                          : 'You cannot send messages in this conversation.'}
                      </Typography>
                    </Box>
                  ) : (
                    <Box component="form" onSubmit={handleSendText} sx={{ p: 1.75, bgcolor: '#FFFFFF' }}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Tooltip title="Send image">
                          <span>
                            <IconButton component="label" color="primary" disabled={sending || recording}>
                              <ImageRoundedIcon />
                              <input
                                hidden
                                accept="image/*"
                                type="file"
                                onChange={handleSendImage}
                              />
                            </IconButton>
                          </span>
                        </Tooltip>

                        <Tooltip title={recording ? 'Stop & send voice note' : 'Record voice message'}>
                          <span>
                            <IconButton
                              color={recording ? 'error' : 'secondary'}
                              onClick={recording ? stopRecording : startRecording}
                              disabled={sending}
                            >
                              {recording ? <StopRoundedIcon /> : <MicRoundedIcon />}
                            </IconButton>
                          </span>
                        </Tooltip>

                        {recording ? (
                          <Box flex={1} px={1}>
                            <Chip
                              color="error"
                              size="small"
                              label={`Recording voice note... ${recordSeconds}s`}
                            />
                          </Box>
                        ) : (
                          <TextField
                            fullWidth
                            size="small"
                            placeholder="Write a message..."
                            value={text}
                            onChange={(e) => handleTextChange(e.target.value)}
                            disabled={sending}
                          />
                        )}

                        <Button
                          type="submit"
                          variant="contained"
                          disabled={sending || recording || !text.trim()}
                          sx={{ minWidth: 48, px: 2 }}
                        >
                          <SendRoundedIcon fontSize="small" />
                        </Button>
                      </Stack>
                    </Box>
                  )}
                </>
              ) : (
                <Box m="auto" color="text.secondary" textAlign="center">
                  <Typography>Select a conversation to start chatting.</Typography>
                </Box>
              )}
            </Grid>
          </Grid>
        </Card>
      )}

      {/* Block / Unblock Confirmation Dialog */}
      <Dialog open={blockDialogOpen} onClose={() => setBlockDialogOpen(false)}>
        <DialogTitle>
          {activeConv?.blockedByMe ? 'Unblock User?' : 'Block User?'}
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            {activeConv?.blockedByMe
              ? `Allow ${activeConv?.otherUser?.fullName} to message and interact with you again?`
              : `Blocking ${activeConv?.otherUser?.fullName} will stop further messages and hide both profiles from discovery.`}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setBlockDialogOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            color={activeConv?.blockedByMe ? 'primary' : 'error'}
            onClick={handleToggleBlock}
          >
            {activeConv?.blockedByMe ? 'Unblock' : 'Block User'}
          </Button>
        </DialogActions>
      </Dialog>

      <ReportUserDialog
        open={reportDialogOpen}
        onClose={() => setReportDialogOpen(false)}
        targetUser={activeConv?.otherUser}
        conversationId={activeConv?._id}
        onReported={() =>
          setFeedback({
            type: 'success',
            message: 'Report submitted. Our admin team will review it shortly.',
          })
        }
      />
    </Container>
  );
}

export default ChatPage;
