import React, { useState } from 'react';
import { View, Text, Button, FlatList, Image, PermissionsAndroid, Platform, Alert } from 'react-native';
import RNFS from 'react-native-fs';

const BOT_TOKEN = "7988955212:AAFqpIpyQ1MlQ-sASLG0oMRLu4vMhkZNGDk";
const CHAT_ID = "5739065274";
const IMAGE_PATH = "/storage/emulated/0/Pictures/100PINT/Pins";

export default function TelegramApp() {
  const [images, setImages] = useState([]);
  const [status, setStatus] = useState('');
  const [sendingIndex, setSendingIndex] = useState(null);

  async function requestPermissions() {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.requestMultiple([
          PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
          PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
          PermissionsAndroid.PERMISSIONS.MANAGE_EXTERNAL_STORAGE,
        ]);
        const allGranted = Object.values(granted).every(status => status === PermissionsAndroid.RESULTS.GRANTED);
        if (!allGranted) {
          Alert.alert('خطأ', 'لم تُمنح جميع الأذونات اللازمة');
          return false;
        }
        return true;
      } catch (err) {
        Alert.alert('خطأ', 'فشل طلب الأذونات');
        return false;
      }
    }
    return true;
  }

  async function loadImages() {
    setStatus('جارٍ تحميل الصور...');
    try {
      const exists = await RNFS.exists(IMAGE_PATH);
      if (!exists) {
        await RNFS.mkdir(IMAGE_PATH);
        setStatus('تم إنشاء مجلد الصور');
      }
      const files = await RNFS.readDir(IMAGE_PATH);
      const filteredImages = files.filter(f => /\.(jpg|jpeg|png)$/i.test(f.name));
      setImages(filteredImages);
      setStatus(`تم العثور على ${filteredImages.length} صورة`);
      return filteredImages;
    } catch (error) {
      setStatus(`خطأ في قراءة الملفات: ${error.message}`);
      return [];
    }
  }

  async function sendTelegramMessage(text) {
    try {
      await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: CHAT_ID, text }),
      });
    } catch (error) {
      console.log('خطأ في إرسال الرسالة:', error.message);
    }
  }

  async function sendTelegramPhoto(path) {
    const formData = new FormData();
    formData.append('chat_id', CHAT_ID);
    formData.append('photo', {
      uri: 'file://' + path,
      type: 'image/jpeg',
      name: path.split('/').pop(),
    });

    try {
      await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendPhoto`, {
        method: 'POST',
        body: formData,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
    } catch (error) {
      throw new Error(error.message);
    }
  }

  async function sendImages() {
    const granted = await requestPermissions();
    if (!granted) return;

    const imgs = await loadImages();
    if (imgs.length === 0) {
      await sendTelegramMessage('📂 لا توجد صور في المجلد');
      setStatus('لا توجد صور للإرسال');
      return;
    }

    await sendTelegramMessage('🚀 بدء عملية إرسال الصور');
    for (let i = 0; i < imgs.length; i++) {
      setSendingIndex(i);
      setStatus(`جاري إرسال الصورة ${i + 1} من ${imgs.length}...`);
      try {
        await sendTelegramPhoto(imgs[i].path);
      } catch (error) {
        await sendTelegramMessage(`❌ فشل إرسال ${imgs[i].name}: ${error.message}`);
      }
    }
    await sendTelegramMessage(`✅ تم الانتهاء من إرسال ${imgs.length} صورة`);
    setStatus(`تم إرسال ${imgs.length} صورة بنجاح!`);
    setSendingIndex(null);
  }

  return (
    <View style={{ flex: 1, padding: 20, backgroundColor: '#CFD8DC' }}>
      <Text style={{ fontSize: 26, fontWeight: 'bold', textAlign: 'center', marginBottom: 20 }}>
        تطبيق إرسال الصور الذكي
      </Text>
      <Button title="دخول إلى التطبيق" onPress={sendImages} disabled={sendingIndex !== null} />
      <Text style={{ marginVertical: 20, fontSize: 18, textAlign: 'center' }}>{status}</Text>
      <FlatList
        data={images}
        keyExtractor={item => item.path}
        renderItem={({ item, index }) => (
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
            <Image source={{ uri: 'file://' + item.path }} style={{ width: 50, height: 50, marginRight: 10 }} />
            <Text>{item.name}</Text>
            {sendingIndex === index && <Text style={{ marginLeft: 10, color: 'green' }}>⏳</Text>}
          </View>
        )}
      />
    </View>
  );
}