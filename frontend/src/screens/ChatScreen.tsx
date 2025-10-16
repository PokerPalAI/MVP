import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Text,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import MessageBubble from '../components/MessageBubble';
import ChatInput from '../components/ChatInput';
import ConversationSidebar from '../components/ConversationSidebar';
import HandReviewModal, { HandReviewParameters } from '../components/HandReviewModal';
import { sendMessage, getChatHistory, getConversations, deleteConversation } from '../services/api';
import { COLORS } from '../constants/config';

interface Message {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

interface Conversation {
  id: number;
  title: string;
  game_type?: string;
  game_format?: string;
  stakes?: string;
  play_mode?: string;
  position?: string;
  stack_size?: string;
  hole_cards?: string;
  decision_point?: string;
  updated_at: string;
  message_count: number;
}

export default function ChatScreen() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [conversationsLoading, setConversationsLoading] = useState(true);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [pendingParameters, setPendingParameters] = useState<HandReviewParameters | null>(null);
  const flatListRef = useRef<FlatList>(null);

  // Load conversations on mount
  useEffect(() => {
    loadConversations();
  }, []);

  // Load messages when conversation is selected
  useEffect(() => {
    if (selectedConversationId) {
      loadChatHistory(selectedConversationId);
    } else {
      setMessages([]);
    }
  }, [selectedConversationId]);

  const loadConversations = async () => {
    try {
      setConversationsLoading(true);
      const response = await getConversations();
      setConversations(response.conversations || []);
      
      // Auto-select first conversation if exists and none selected
      if (!selectedConversationId && response.conversations && response.conversations.length > 0) {
        setSelectedConversationId(response.conversations[0].id);
      }
    } catch (error: any) {
      console.error('Failed to load conversations:', error);
    } finally {
      setConversationsLoading(false);
    }
  };

  const loadChatHistory = async (conversationId: number) => {
    try {
      const response = await getChatHistory(conversationId);
      setMessages(response.messages || []);
      
      // Scroll to bottom after loading
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: false });
      }, 100);
    } catch (error: any) {
      console.error('Failed to load chat history:', error);
      Alert.alert('Error', 'Failed to load conversation history');
    }
  };

  const handleSend = async (text: string) => {
    if (!text.trim()) return;

    // If this is a new conversation and no parameters set, show modal
    if (!selectedConversationId && !pendingParameters) {
      setModalVisible(true);
      return;
    }

    // Create temporary user message
    const tempUserMessage: Message = {
      id: Date.now(),
      role: 'user',
      content: text,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, tempUserMessage]);
    setLoading(true);

    try {
      const response = await sendMessage(
        text, 
        selectedConversationId || undefined,
        pendingParameters || undefined
      );
      
      // Clear pending parameters after first message
      if (pendingParameters) {
        setPendingParameters(null);
      }
      
      // Update selected conversation ID if this is the first message
      if (!selectedConversationId && response.conversationId) {
        setSelectedConversationId(response.conversationId);
        // Reload conversations to show the new one
        await loadConversations();
      } else {
        // Reload conversations to update metadata
        await loadConversations();
      }

      // Add AI response
      setMessages((prev) => [...prev, response.message]);

      // Scroll to bottom
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } catch (error: any) {
      Alert.alert(
        'Error',
        error.response?.data?.error || 'Failed to send message. Please check if the backend is running.'
      );
      // Remove the temporary message on error
      setMessages((prev) => prev.filter((m) => m.id !== tempUserMessage.id));
    } finally {
      setLoading(false);
    }
  };

  const handleNewConversation = () => {
    setSelectedConversationId(null);
    setMessages([]);
    setPendingParameters(null);
    setModalVisible(true);
  };

  const handleModalSubmit = (parameters: HandReviewParameters) => {
    setPendingParameters(parameters);
    setModalVisible(false);
    // Focus is already on the new conversation
  };

  const handleModalClose = () => {
    setModalVisible(false);
    // If no conversation selected and no pending params, user cancelled
    if (!selectedConversationId && !pendingParameters) {
      // Do nothing, stay on empty state
    }
  };

  const handleDeleteConversation = async (id: number) => {
    console.log('Delete button clicked for conversation ID:', id);
    
    Alert.alert(
      'Delete Hand Review',
      'Are you sure you want to permanently delete this hand review? This action cannot be undone and will remove all messages and data from the database.',
      [
        { 
          text: 'Cancel', 
          style: 'cancel',
          onPress: () => console.log('Delete cancelled')
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            console.log('Delete confirmed, calling API for conversation ID:', id);
            
            try {
              console.log('Calling deleteConversation API...');
              const response = await deleteConversation(id);
              console.log('Delete API response:', response);
              
              // If deleted conversation was selected, start new one
              if (id === selectedConversationId) {
                console.log('Deleted conversation was selected, clearing it');
                setSelectedConversationId(null);
                setMessages([]);
                setPendingParameters(null);
              }
              
              // Reload conversations
              console.log('Reloading conversations list...');
              await loadConversations();
              
              console.log('Delete successful!');
              Alert.alert('Success', 'Hand review deleted successfully');
            } catch (error: any) {
              console.error('Delete error:', error);
              console.error('Error details:', {
                message: error.message,
                response: error.response?.data,
                status: error.response?.status
              });
              
              Alert.alert(
                'Delete Failed', 
                error.response?.data?.error || error.message || 'Failed to delete conversation. Please try again.'
              );
            }
          },
        },
      ]
    );
  };

  const screenWidth = Dimensions.get('window').width;
  const isDesktop = screenWidth > 768; // Show sidebar on tablet/web
  const [desktopSidebarVisible, setDesktopSidebarVisible] = useState(true); // Desktop sidebar toggle
  const showSidebar = (isDesktop && desktopSidebarVisible) || sidebarVisible;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={90}
    >
      <View style={styles.contentContainer}>
        {showSidebar && !isDesktop && (
          <TouchableOpacity 
            style={styles.overlay} 
            activeOpacity={1} 
            onPress={() => setSidebarVisible(false)}
          />
        )}
        
        {showSidebar && (
          <View style={[styles.sidebarContainer, !isDesktop && styles.sidebarMobile]}>
            {!isDesktop && (
              <View style={styles.sidebarHeaderMobile}>
                <Text style={styles.sidebarTitle}>Hand Reviews</Text>
                <View style={styles.sidebarActions}>
                  <TouchableOpacity
                    onPress={() => {
                      handleNewConversation();
                      setSidebarVisible(false);
                    }}
                    style={styles.newButtonMobile}
                  >
                    <Ionicons name="add-circle" size={24} color={COLORS.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.closeButton}
                    onPress={() => setSidebarVisible(false)}
                  >
                    <Ionicons name="close" size={24} color={COLORS.text} />
                  </TouchableOpacity>
                </View>
              </View>
            )}
            <ConversationSidebar
              conversations={conversations}
              selectedConversationId={selectedConversationId}
              onSelectConversation={(id) => {
                setSelectedConversationId(id);
                if (!isDesktop) setSidebarVisible(false);
              }}
              onNewConversation={() => {
                handleNewConversation();
                if (!isDesktop) setSidebarVisible(false);
              }}
              onDeleteConversation={handleDeleteConversation}
              loading={conversationsLoading}
              hideHeader={!isDesktop}
            />
          </View>
        )}
        
        <View style={styles.chatContainer}>
          <View style={styles.mobileHeader}>
            <TouchableOpacity
              style={styles.menuButton}
              onPress={() => {
                if (isDesktop) {
                  setDesktopSidebarVisible(!desktopSidebarVisible);
                } else {
                  setSidebarVisible(!sidebarVisible);
                }
              }}
            >
              <Ionicons name={showSidebar ? "menu-outline" : "menu"} size={24} color={COLORS.text} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>PokerPal</Text>
          </View>
          
          <View style={styles.messagesContainer}>
            {messages.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyTitle}>Start a Hand Review</Text>
                <Text style={styles.emptyText}>
                  {pendingParameters 
                    ? "Your hand details are ready. Start describing what happened!"
                    : "Click the button below to set up your hand details, then describe what happened."}
                </Text>
                {pendingParameters && (
                  <View style={styles.parametersPreview}>
                    <Text style={styles.previewTitle}>Hand Setup:</Text>
                    <Text style={styles.previewText}>Game: {pendingParameters.game_type}</Text>
                    <Text style={styles.previewText}>Format: {pendingParameters.game_format} - {pendingParameters.stakes}</Text>
                    <Text style={styles.previewText}>Mode: {pendingParameters.play_mode}</Text>
                    <Text style={styles.previewText}>Position: {pendingParameters.position}</Text>
                    <Text style={styles.previewText}>Stack: {pendingParameters.stack_size}</Text>
                    <Text style={styles.previewText}>Cards: {pendingParameters.hole_cards}</Text>
                  </View>
                )}
                {!pendingParameters && (
                  <TouchableOpacity 
                    style={styles.setupButton}
                    onPress={() => setModalVisible(true)}
                  >
                    <Ionicons name="add-circle" size={24} color="#FFFFFF" />
                    <Text style={styles.setupButtonText}>Set Up Hand Details</Text>
                  </TouchableOpacity>
                )}
              </View>
            ) : (
              <FlatList
                ref={flatListRef}
                style={styles.messagesList}
                data={messages}
                keyExtractor={(item) => item.id.toString()}
                renderItem={({ item }) => <MessageBubble message={item} />}
                contentContainerStyle={styles.messageList}
                onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
                scrollEnabled={true}
                showsVerticalScrollIndicator={true}
                maintainVisibleContentPosition={{
                  minIndexForVisible: 0,
                  autoscrollToTopThreshold: 10,
                }}
              />
            )}
          </View>
          
          <View style={styles.inputContainer}>
            <ChatInput onSend={handleSend} loading={loading} />
          </View>
        </View>
      </View>

      <HandReviewModal
        visible={modalVisible}
        onClose={handleModalClose}
        onSubmit={handleModalSubmit}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  contentContainer: {
    flex: 1,
    flexDirection: 'row',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    zIndex: 999,
  },
  sidebarContainer: {
    width: 280,
    borderRightWidth: 1,
    borderRightColor: COLORS.border,
  },
  sidebarMobile: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    zIndex: 1000,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: {
      width: 2,
      height: 0,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  sidebarHeaderMobile: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: '#FFFFFF',
  },
  sidebarTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
  },
  sidebarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  newButtonMobile: {
    padding: 4,
  },
  closeButton: {
    padding: 4,
  },
  chatContainer: {
    flex: 1,
    flexDirection: 'column',
  },
  mobileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: '#FFFFFF',
  },
  menuButton: {
    padding: 8,
    marginRight: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
  },
  messagesContainer: {
    flex: 1,
    position: 'relative',
  },
  messagesList: {
    flex: 1,
  },
  messageList: {
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  inputContainer: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: '#FFFFFF',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 12,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 20,
  },
  exampleContainer: {
    backgroundColor: '#F5F5F5',
    padding: 16,
    borderRadius: 12,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
    width: '100%',
    maxWidth: 400,
  },
  exampleTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  exampleText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
    lineHeight: 20,
  },
  parametersPreview: {
    backgroundColor: '#F5F5F5',
    padding: 16,
    borderRadius: 12,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
    width: '100%',
    maxWidth: 400,
    marginTop: 16,
  },
  previewTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  previewText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  setupButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 16,
    gap: 8,
  },
  setupButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
