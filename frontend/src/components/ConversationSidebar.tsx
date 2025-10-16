import React from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/config';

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

interface ConversationSidebarProps {
  conversations: Conversation[];
  selectedConversationId: number | null;
  onSelectConversation: (id: number) => void;
  onNewConversation: () => void;
  onDeleteConversation: (id: number) => void;
  loading?: boolean;
  hideHeader?: boolean;
}

export default function ConversationSidebar({
  conversations,
  selectedConversationId,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  loading = false,
  hideHeader = false,
}: ConversationSidebarProps) {
  const handleDelete = (id: number) => {
    // Call delete handler without propagating to parent
    onDeleteConversation(id);
  };

  const renderConversation = ({ item }: { item: Conversation }) => {
    const isSelected = item.id === selectedConversationId;
    
    return (
      <View style={[styles.conversationItem, isSelected && styles.conversationItemSelected]}>
        <TouchableOpacity
          style={styles.conversationContent}
          onPress={() => onSelectConversation(item.id)}
          activeOpacity={0.7}
        >
          <View style={styles.conversationHeader}>
            <Text style={[styles.conversationTitle, isSelected && styles.textSelected]} numberOfLines={1}>
              {item.hole_cards || 'New Chat'}
            </Text>
          </View>
          
          <View style={styles.conversationMeta}>
            {item.game_type && (
              <Text style={styles.metaText} numberOfLines={1}>
                {item.game_type}
              </Text>
            )}
            {item.stakes && (
              <Text style={styles.metaText} numberOfLines={1}>
                {item.stakes}
              </Text>
            )}
            {item.position && (
              <Text style={styles.metaText} numberOfLines={1}>
                {item.position}
              </Text>
            )}
            {item.stack_size && (
              <Text style={styles.metaText} numberOfLines={1}>
                {item.stack_size}
              </Text>
            )}
          </View>
          
          {item.decision_point && (
            <Text style={styles.decisionText} numberOfLines={2}>
              {item.decision_point}
            </Text>
          )}
          
          <Text style={styles.timestampText}>
            {new Date(item.updated_at).toLocaleDateString()} · {item.message_count} msgs
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          onPress={() => handleDelete(item.id)}
          style={styles.deleteButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="trash-outline" size={18} color="#FF4444" />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {!hideHeader && (
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Hand Reviews</Text>
          <TouchableOpacity onPress={onNewConversation} style={styles.newButton}>
            <Ionicons name="add-circle" size={28} color={COLORS.primary} />
          </TouchableOpacity>
        </View>
      )}
      
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={conversations}
          renderItem={renderConversation}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="chatbubbles-outline" size={48} color={COLORS.textSecondary} />
              <Text style={styles.emptyText}>No hand reviews yet</Text>
              <Text style={styles.emptySubtext}>Tap + to start analyzing a hand</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
    borderRightWidth: 1,
    borderRightColor: COLORS.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: '#FFFFFF',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  newButton: {
    padding: 4,
  },
  listContent: {
    padding: 8,
  },
  conversationItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  conversationItemSelected: {
    borderColor: COLORS.primary,
    borderWidth: 2,
    backgroundColor: '#F0F7FF',
  },
  conversationContent: {
    flex: 1,
    padding: 12,
  },
  conversationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  deleteButton: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
    backgroundColor: '#FFEBEE',
    borderLeftWidth: 1,
    borderLeftColor: '#FFCDD2',
  },
  conversationTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    flex: 1,
  },
  textSelected: {
    color: COLORS.primary,
  },
  conversationMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 6,
  },
  metaText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    backgroundColor: '#E9ECEF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  decisionText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 6,
    fontStyle: 'italic',
  },
  timestampText: {
    fontSize: 10,
    color: COLORS.textSecondary,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 60,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 8,
  },
});

