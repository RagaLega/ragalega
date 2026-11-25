import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Button, Snackbar, Text } from 'react-native-paper';
import { Field } from '../../../components/Field';
import { tokens } from '../../../theme/tokens';
import type { AuthStackParamList } from '../../../navigation/types';
import { isPhone, isStrongPassword, passwordError, required } from '../../../utils/validation';
import { useAuth } from '../../../context/AuthContext';
import { demoOtpAllowed, sendOtp, verifyOtpWithProof } from '../../../services/otpService';
import { AuthShell } from '../components/AuthShell';
import { RegistrationStepper } from '../components/RegistrationStepper';
import { SectionCard } from '../components/SectionCard';

type Navigation = NativeStackNavigationProp<AuthStackParamList, 'RegisterCustomer'>;

const STEPS = ['Data Diri', 'Verifikasi', 'Kata Sandi'];

export function RegisterCustomerScreen() {
  const navigation = useNavigation<Navigation>();
  const { registerCustomerAccount } = useAuth();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpProof, setOtpProof] = useState('');
  const [demoOtp, setDemoOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const send = async () => {
    setError('');
    if (required(name, 'Nama lengkap') || !isPhone(phone)) {
      setError('Nama lengkap dan nomor HP aktif wajib valid.');
      return;
    }
    setBusy(true);
    try {
      const code = await sendOtp(phone);
      setDemoOtp(code ?? '');
      setOtp('');
      setOtpProof('');
      setStep(2);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'OTP gagal dikirim.');
    } finally {
      setBusy(false);
    }
  };

  const confirmOtp = async () => {
    setError('');
    if (otp.trim().length !== 6) {
      setError('Masukkan kode OTP 6 digit.');
      return;
    }
    setBusy(true);
    try {
      const verification = await verifyOtpWithProof(phone, otp);
      if (!verification.verified) {
        setError('Kode OTP salah atau sudah kedaluwarsa.');
        return;
      }
      setOtpProof(verification.proof ?? '');
      setStep(3);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Verifikasi gagal.');
    } finally {
      setBusy(false);
    }
  };

  const finish = async () => {
    setError('');
    const passwordMessage = passwordError(password);
    if (passwordMessage) {
      setError(passwordMessage);
      return;
    }
    if (!isStrongPassword(password) || password !== confirmPassword) {
      setError('Konfirmasi kata sandi tidak sesuai.');
      return;
    }
    setBusy(true);
    try {
      await registerCustomerAccount({ name, phone, password }, otpProof);
      navigation.navigate('Login', {
        role: 'customer',
        notice: 'Registrasi berhasil. Silakan masuk dengan akun Anda.',
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Pendaftaran gagal.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Buat akun pelanggan"
      subtitle="Tiga langkah singkat untuk menemukan dan memesan layanan."
      eyebrow="Registrasi Pelanggan"
      stepper={<RegistrationStepper labels={STEPS} current={step} />}
      footer={<Button onPress={() => navigation.navigate('Login', { role: 'customer' })}>Sudah punya akun? Masuk</Button>}
    >
      {step === 1 ? (
        <SectionCard
          title="Data diri"
          subtitle="Nama dan nomor HP akan digunakan untuk verifikasi serta login."
        >
          <Field
            label="Nama Lengkap"
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            helper="Gunakan nama sesuai identitas Anda."
          />
          <Field
            label="Nomor HP Aktif"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            maxLength={15}
            helper="Nomor ini akan menerima kode OTP."
          />
          <Button mode="contained" onPress={send} loading={busy} disabled={busy} style={styles.action}>
            Kirim Kode OTP
          </Button>
        </SectionCard>
      ) : null}

      {step === 2 ? (
        <SectionCard
          title="Verifikasi nomor"
          subtitle={
            demoOtpAllowed
              ? 'Mode demo lokal aktif. Kode OTP ditampilkan di layar dan tidak memakai WhatsApp.'
              : `Kode OTP dikirim melalui WhatsApp ke ${phone}.`
          }
        >
          {demoOtpAllowed ? (
            <Text variant="titleMedium" style={styles.demoCode}>
              {demoOtp}
            </Text>
          ) : null}
          <Field
            label="Kode OTP"
            value={otp}
            onChangeText={setOtp}
            keyboardType="numeric"
            maxLength={6}
            autoCapitalize="none"
            helper="Masukkan enam digit kode OTP."
          />
          <Button mode="contained" onPress={confirmOtp} loading={busy} disabled={busy} style={styles.action}>
            Verifikasi OTP
          </Button>
          <Button onPress={send} disabled={busy}>
            Kirim Ulang Kode
          </Button>
          <Button onPress={() => setStep(1)}>Ubah Nomor</Button>
        </SectionCard>
      ) : null}

      {step === 3 ? (
        <SectionCard
          title="Kata sandi"
          subtitle="Buat kata sandi yang kuat untuk melindungi akun Anda."
        >
          <Field
            label="Kata Sandi"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            helper="Minimal 8 karakter, huruf besar, huruf kecil, angka, dan simbol."
          />
          <Field
            label="Konfirmasi Kata Sandi"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
          />
          <Button mode="contained" onPress={finish} loading={busy} disabled={busy} style={styles.action}>
            Daftar
          </Button>
          <Button onPress={() => setStep(2)}>Kembali ke Verifikasi</Button>
        </SectionCard>
      ) : null}

      <Snackbar visible={Boolean(error)} onDismiss={() => setError('')} duration={5000}>
        {error}
      </Snackbar>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  action: { marginTop: tokens.space.sm, marginBottom: tokens.space.sm },
  demoCode: {
    color: tokens.color.primaryDark,
    fontWeight: '700',
    letterSpacing: 4,
    textAlign: 'center',
    marginBottom: tokens.space.md,
  },
});
