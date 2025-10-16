import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/config';

interface HandReviewModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (parameters: HandReviewParameters) => void;
}

export interface HandReviewParameters {
  game_type: string;
  game_format: string;
  stakes: string;
  play_mode: string;
  position: string;
  stack_size: string;
  hole_cards: string;
  decision_point: string;
}

export default function HandReviewModal({ visible, onClose, onSubmit }: HandReviewModalProps) {
  const [parameters, setParameters] = useState<HandReviewParameters>({
    game_type: '',
    game_format: '',
    stakes: '',
    play_mode: '',
    position: '',
    stack_size: '',
    hole_cards: '',
    decision_point: '',
  });

  const [errors, setErrors] = useState<Partial<Record<keyof HandReviewParameters, boolean>>>({});

  const gameTypes = ['No-Limit Hold\'em', 'Pot-Limit Omaha', 'Limit Hold\'em', 'Other'];
  const gameFormats = ['Cash Game', 'Tournament'];
  const playModes = ['Live', 'Online'];
  const positions = ['UTG', 'UTG+1', 'MP', 'CO', 'BTN', 'SB', 'BB'];

  const updateParameter = (key: keyof HandReviewParameters, value: string) => {
    setParameters(prev => ({ ...prev, [key]: value }));
    // Clear error when user starts typing
    if (errors[key]) {
      setErrors(prev => ({ ...prev, [key]: false }));
    }
  };

  const handleSubmit = () => {
    // Validate all required fields
    const newErrors: Partial<Record<keyof HandReviewParameters, boolean>> = {};
    let hasError = false;

    (Object.keys(parameters) as Array<keyof HandReviewParameters>).forEach(key => {
      if (!parameters[key] || !parameters[key].trim()) {
        newErrors[key] = true;
        hasError = true;
      }
    });

    if (hasError) {
      setErrors(newErrors);
      return;
    }

    onSubmit(parameters);
    // Reset form
    setParameters({
      game_type: '',
      game_format: '',
      stakes: '',
      play_mode: '',
      position: '',
      stack_size: '',
      hole_cards: '',
      decision_point: '',
    });
    setErrors({});
  };

  const handleCancel = () => {
    // Reset form
    setParameters({
      game_type: '',
      game_format: '',
      stakes: '',
      play_mode: '',
      position: '',
      stack_size: '',
      hole_cards: '',
      decision_point: '',
    });
    setErrors({});
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleCancel}
    >
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          <View style={styles.header}>
            <Text style={styles.title}>New Hand Review</Text>
            <TouchableOpacity onPress={handleCancel} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={COLORS.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Game Type */}
            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Game Type *</Text>
              <View style={styles.buttonGroup}>
                {gameTypes.map(type => (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.optionButton,
                      parameters.game_type === type && styles.optionButtonSelected,
                      errors.game_type && !parameters.game_type && styles.optionButtonError,
                    ]}
                    onPress={() => updateParameter('game_type', type)}
                  >
                    <Text style={[
                      styles.optionButtonText,
                      parameters.game_type === type && styles.optionButtonTextSelected,
                    ]}>
                      {type}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Game Format */}
            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Game Format *</Text>
              <View style={styles.buttonGroup}>
                {gameFormats.map(format => (
                  <TouchableOpacity
                    key={format}
                    style={[
                      styles.optionButton,
                      parameters.game_format === format && styles.optionButtonSelected,
                      errors.game_format && !parameters.game_format && styles.optionButtonError,
                    ]}
                    onPress={() => updateParameter('game_format', format)}
                  >
                    <Text style={[
                      styles.optionButtonText,
                      parameters.game_format === format && styles.optionButtonTextSelected,
                    ]}>
                      {format}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Stakes */}
            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Stakes *</Text>
              <TextInput
                style={[
                  styles.textInput,
                  errors.stakes && !parameters.stakes && styles.textInputError,
                ]}
                placeholder="e.g., $1/$2, $5/$10"
                value={parameters.stakes}
                onChangeText={(value) => updateParameter('stakes', value)}
              />
            </View>

            {/* Play Mode */}
            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Play Mode *</Text>
              <View style={styles.buttonGroup}>
                {playModes.map(mode => (
                  <TouchableOpacity
                    key={mode}
                    style={[
                      styles.optionButton,
                      parameters.play_mode === mode && styles.optionButtonSelected,
                      errors.play_mode && !parameters.play_mode && styles.optionButtonError,
                    ]}
                    onPress={() => updateParameter('play_mode', mode)}
                  >
                    <Text style={[
                      styles.optionButtonText,
                      parameters.play_mode === mode && styles.optionButtonTextSelected,
                    ]}>
                      {mode}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Position */}
            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Hero's Position *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.buttonGroup}>
                  {positions.map(pos => (
                    <TouchableOpacity
                      key={pos}
                      style={[
                        styles.optionButton,
                        parameters.position === pos && styles.optionButtonSelected,
                        errors.position && !parameters.position && styles.optionButtonError,
                      ]}
                      onPress={() => updateParameter('position', pos)}
                    >
                      <Text style={[
                        styles.optionButtonText,
                        parameters.position === pos && styles.optionButtonTextSelected,
                      ]}>
                        {pos}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            </View>

            {/* Stack Size */}
            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Hero's Stack Size *</Text>
              <TextInput
                style={[
                  styles.textInput,
                  errors.stack_size && !parameters.stack_size && styles.textInputError,
                ]}
                placeholder="e.g., 100BB, $200"
                value={parameters.stack_size}
                onChangeText={(value) => updateParameter('stack_size', value)}
              />
            </View>

            {/* Hole Cards */}
            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Hero's Hole Cards *</Text>
              <TextInput
                style={[
                  styles.textInput,
                  errors.hole_cards && !parameters.hole_cards && styles.textInputError,
                ]}
                placeholder="e.g., AKs, QQ, 7♠6♠"
                value={parameters.hole_cards}
                onChangeText={(value) => updateParameter('hole_cards', value)}
                autoCapitalize="characters"
              />
            </View>

            {/* Decision Point */}
            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Decision Point *</Text>
              <TextInput
                style={[
                  styles.textInputMultiline,
                  errors.decision_point && !parameters.decision_point && styles.textInputError,
                ]}
                placeholder="What are you unsure about? e.g., Should I have folded pre-flop? Did I bet too much on the turn?"
                value={parameters.decision_point}
                onChangeText={(value) => updateParameter('decision_point', value)}
                multiline
                numberOfLines={4}
              />
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity
              style={[styles.button, styles.cancelButton]}
              onPress={handleCancel}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, styles.submitButton]}
              onPress={handleSubmit}
            >
              <Text style={styles.submitButtonText}>Start Review</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    width: '100%',
    maxWidth: 600,
    maxHeight: '90%',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
      },
      android: {
        elevation: 5,
      },
    }),
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
  },
  closeButton: {
    padding: 4,
  },
  content: {
    padding: 20,
  },
  fieldContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  buttonGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#FFFFFF',
  },
  optionButtonSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  optionButtonError: {
    borderColor: '#FF4444',
  },
  optionButtonText: {
    fontSize: 14,
    color: COLORS.text,
  },
  optionButtonTextSelected: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  textInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: '#FFFFFF',
  },
  textInputMultiline: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: '#FFFFFF',
    minHeight: 80,
    textAlignVertical: 'top',
  },
  textInputError: {
    borderColor: '#FF4444',
  },
  footer: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  submitButton: {
    backgroundColor: COLORS.primary,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

