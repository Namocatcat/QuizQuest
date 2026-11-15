import React from 'react';
import { Modal, View, Text, TouchableOpacity } from 'react-native';
import { C } from './theme';

// Reusable popup: big icon, title, message, two buttons (or one when single = true).
export default function ConfirmDialog({
  visible, icon = '❓', title, message,
  confirmLabel = 'Yes', cancelLabel = 'Cancel', danger, single, onConfirm, onCancel,
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={single ? onConfirm : onCancel}>
      <View style={{ flex: 1, backgroundColor: 'rgba(20,8,60,0.85)', justifyContent: 'center', padding: 24 }}>
        <View style={{ backgroundColor: '#fff', borderRadius: 26, padding: 22, alignItems: 'center' }}>
          <View style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: danger ? C.redSoft : '#efe9ff', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
            <Text style={{ fontSize: 38 }}>{icon}</Text>
          </View>
          <Text style={{ fontSize: 22, fontWeight: '800', color: C.ink, textAlign: 'center', marginBottom: 6 }}>{title}</Text>
          <Text style={{ fontSize: 16, color: C.mute, textAlign: 'center', marginBottom: 20 }}>{message}</Text>

          <View style={{ flexDirection: 'row', alignSelf: 'stretch' }}>
            {!single && (
              <TouchableOpacity accessibilityRole="button" accessibilityLabel={cancelLabel} onPress={onCancel}
                style={{ flex: 1, minHeight: 52, marginRight: 8, borderRadius: 16, backgroundColor: '#efe9ff', borderBottomWidth: 3, borderColor: '#cfc6f2', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 }}>
                <Text style={{ fontSize: 16, fontWeight: '800', color: C.ink, textAlign: 'center' }}>{cancelLabel}</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={confirmLabel} onPress={onConfirm}
              style={{ flex: 1, minHeight: 52, borderRadius: 16, backgroundColor: danger ? C.red : C.yellow, borderBottomWidth: 3, borderColor: danger ? '#c93c41' : C.yellowDark, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: danger ? '#fff' : C.ink, textAlign: 'center' }}>{confirmLabel}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}