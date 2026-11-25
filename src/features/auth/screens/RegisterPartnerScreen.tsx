import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Button, Snackbar, Text } from 'react-native-paper';
import { Field } from '../../../components/Field';
import { PhotoPicker } from '../../../components/PhotoPicker';
import { SAMPLE_SERVICE_PHOTO_URI } from '../../../data/seed';
import { tokens } from '../../../theme/tokens';
import type { AuthStackParamList } from '../../../navigation/types';
import { isEmail, isPhone, isStrongPassword, passwordError, required } from '../../../utils/validation';
import { useAuth } from '../../../context/AuthContext';
import { deleteCreatedAccount } from '../../../services/authService';
import { createPartner, deletePartnerRegistration, saveService, saveTherapist } from '../../../services/partnerService';
import { getCurrentCoordinates } from '../../../services/locationService';
import { demoOtpAllowed, sendOtp, verifyOtpWithProof } from '../../../services/otpService';
import type { ServiceCategory } from '../../../types/common';
import { createId } from '../../../utils/id';
import { AuthShell } from '../components/AuthShell';
import { ChoiceGroup } from '../components/ChoiceGroup';
import { RegistrationStepper } from '../components/RegistrationStepper';
import { RegistrationSummary, type SummaryRow } from '../components/RegistrationSummary';
import { SectionCard } from '../components/SectionCard';
import { ServiceFormItem, type ServiceFormValue } from '../components/ServiceFormItem';

type Navigation = NativeStackNavigationProp<AuthStackParamList, 'RegisterPartner'>;
type Mode = 'onsite' | 'home';

const STEPS = ['Data Pemilik', 'OTP', 'Kata Sandi', 'Info Usaha', 'Layanan', 'Ringkasan'];

const CATEGORY_OPTIONS: { value: ServiceCategory; label: string }[] = [
  { value: 'spa', label: 'Spa' },
  { value: 'refleksi', label: 'Refleksi' },
  { value: 'pijat', label: 'Pijat' },
];

const MODE_OPTIONS: { value: Mode; label: string }[] = [
  { value: 'onsite', label: 'On-site' },
  { value: 'home', label: 'Home Service' },
];

const CATEGORY_LABELS: Record<ServiceCategory, string> = {
  spa: 'Spa',
  refleksi: 'Refleksi',
  pijat: 'Pijat',
};

const MODE_LABELS: Record<Mode, string> = {
  onsite: 'On-site',
  home: 'Home Service',
};

const ALL_DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

const DEFAULT_THERAPIST_TIMES = ['09:00', '14:00', '18:00'];

const SERVICE_PRESETS: Record<ServiceCategory, { name: string; price: number; duration: number }[]> = {
  refleksi: [
    { name: 'Refleksi Kaki Relaksasi', price: 70000, duration: 60 },
    { name: 'Refleksi Punggung & Bahu', price: 95000, duration: 75 },
  ],
  spa: [
    { name: 'Body Scrub & Aromaterapi', price: 130000, duration: 90 },
    { name: 'Facial Herbal Spa', price: 110000, duration: 75 },
  ],
  pijat: [
    { name: 'Pijat Tradisional Kebugaran', price: 80000, duration: 60 },
    { name: 'Pijat Terapi Pegal Linu', price: 100000, duration: 75 },
  ],
};

const PRESET_SERVICE_NAMES = Object.values(SERVICE_PRESETS).flat().map((service) => service.name);

const LOCATION_PRESETS = [
  {
    label: 'Set Lokasi Meulaboh (Aceh Barat)',
    latitude: '4.1449',
    longitude: '96.1285',
    address: 'Jl. Manek Roo No. 15, Johan Pahlawan, Meulaboh, Aceh Barat',
  },
  {
    label: 'Set Lokasi Tapaktuan (Aceh Selatan)',
    latitude: '3.2583',
    longitude: '97.1794',
    address: 'Jl. Merdeka No. 8, Tapaktuan, Aceh Selatan',
  },
];

function buildPresetServices(category: ServiceCategory): ServiceFormValue[] {
  return SERVICE_PRESETS[category].map((service) => ({
    name: service.name,
    price: String(service.price),
    duration: String(service.duration),
    modes: ['onsite', 'home'],
    photoUri: SAMPLE_SERVICE_PHOTO_URI,
  }));
}

function shouldUsePresetServices(services: ServiceFormValue[]): boolean {
  return services.length === 0 || services.every((service) => !service.name.trim() || PRESET_SERVICE_NAMES.includes(service.name.trim()));
}

export function RegisterPartnerScreen() {
  const navigation = useNavigation<Navigation>();
  const { registerPartnerAccount } = useAuth();
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [ownerAddress, setOwnerAddress] = useState('');
  const [otp, setOtp] = useState('');
  const [otpProof, setOtpProof] = useState('');
  const [demoOtp, setDemoOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [category, setCategory] = useState<ServiceCategory>('spa');
  const [description, setDescription] = useState('');
  const [businessAddress, setBusinessAddress] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [open, setOpen] = useState('09:00');
  const [close, setClose] = useState('21:00');
  const [days, setDays] = useState('Senin,Selasa,Rabu,Kamis,Jumat,Sabtu');
  const [modes, setModes] = useState<Mode[]>(['onsite']);
  const [radius, setRadius] = useState('5');
  const [transportFee, setTransportFee] = useState('0');
  const [bankName, setBankName] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [bankAccountName, setBankAccountName] = useState('');
  const [photoUri, setPhotoUri] = useState<string | undefined>();
  const [documentUris, setDocumentUris] = useState<string[]>([]);
  const [services, setServices] = useState<ServiceFormValue[]>(() => buildPresetServices('spa'));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const validateOwner = () => {
    if (required(ownerName, 'Nama pemilik') || !isPhone(phone) || required(ownerAddress, 'Alamat pemilik')) {
      return 'Lengkapi data pemilik dengan nomor HP yang valid.';
    }
    if (email.trim() && !isEmail(email)) {
      return 'Format email tidak valid.';
    }
    return '';
  };

  const validateBusiness = () => {
    if (
      required(businessName, 'Nama usaha') ||
      required(businessAddress, 'Alamat usaha') ||
      required(description, 'Deskripsi usaha')
    ) {
      return 'Lengkapi informasi usaha.';
    }
    if (!latitude || !longitude || Number.isNaN(Number(latitude)) || Number.isNaN(Number(longitude))) {
      return 'Lokasi usaha wajib diisi. Gunakan lokasi saat ini atau tombol lokasi demo.';
    }
    if (modes.length === 0) {
      return 'Pilih minimal satu jenis layanan.';
    }
    if (!photoUri) {
      return 'Foto usaha wajib diunggah.';
    }
    if (!documentUris[0]) {
      return 'Foto KTP wajib diunggah.';
    }
    if (
      required(bankName, 'Nama bank') ||
      required(bankAccountNumber, 'Nomor rekening') ||
      required(bankAccountName, 'Nama pemilik rekening')
    ) {
      return 'Rekening mitra wajib diisi untuk pembayaran transfer.';
    }
    return '';
  };

  const validateServices = () => {
    if (services.length === 0) {
      return 'Tambahkan minimal satu layanan.';
    }
    if (
      services.some(
        (item) =>
          !item.name.trim() ||
          Number(item.price) <= 0 ||
          Number(item.duration) <= 0 ||
          item.modes.length === 0,
      )
    ) {
      return 'Setiap layanan wajib memiliki nama, harga, durasi, dan jenis layanan.';
    }
    return '';
  };

  const send = async () => {
    setError('');
    const ownerError = validateOwner();
    if (ownerError) {
      setError(ownerError);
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
        setError('Kode OTP salah atau kedaluwarsa.');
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

  const confirmPasswordStep = () => {
    setError('');
    const message = passwordError(password);
    if (message || password !== confirmPassword) {
      setError(message ?? 'Konfirmasi kata sandi tidak sesuai.');
      return;
    }
    if (!isStrongPassword(password)) {
      setError('Kata sandi tidak memenuhi syarat kekuatan.');
      return;
    }
    setStep(4);
  };

  const useCurrentLocation = async () => {
    const coords = await getCurrentCoordinates();
    if (!coords) {
      setError('Izin lokasi ditolak. Isi koordinat manual.');
      return;
    }
    setLatitude(String(coords.latitude));
    setLongitude(String(coords.longitude));
  };

  const applyLocationPreset = (preset: (typeof LOCATION_PRESETS)[number]) => {
    setError('');
    setLatitude(preset.latitude);
    setLongitude(preset.longitude);
    setBusinessAddress(preset.address);
  };

  const updateCategory = (next: ServiceCategory) => {
    setCategory(next);
    setServices((current) => (shouldUsePresetServices(current) ? buildPresetServices(next) : current));
  };

  const goToServices = () => {
    setError('');
    const message = validateBusiness();
    if (message) {
      setError(message);
      return;
    }
    setStep(5);
  };

  const goToReview = () => {
    setError('');
    const message = validateServices();
    if (message) {
      setError(message);
      return;
    }
    setStep(6);
  };

  const finish = async () => {
    setError('');
    const ownerError = validateOwner();
    const businessMessage = validateBusiness();
    const serviceMessage = validateServices();
    if (ownerError || businessMessage || serviceMessage) {
      setError(ownerError || businessMessage || serviceMessage);
      return;
    }
    setBusy(true);
    const partnerId = createId('partner');
    let createdPartnerId = '';
    let createdOwnerUid = '';
    try {
      const owner = await registerPartnerAccount(
        {
          name: ownerName,
          phone,
          password,
          email,
          address: ownerAddress,
          businessName,
          businessCategory: category,
          businessAddress,
          partnerId,
          verificationStatus: 'menunggu',
        },
        otpProof,
      );
      createdPartnerId = partnerId;
      createdOwnerUid = owner.uid;
      const partner = await createPartner({
        id: partnerId,
        ownerId: owner.uid,
        ownerName,
        name: businessName,
        category,
        description,
        address: businessAddress,
        latitude: Number(latitude),
        longitude: Number(longitude),
        hours: { open, close, days: days.split(',').map((item) => item.trim()).filter(Boolean) },
        serviceModes: modes,
        homeServiceRadiusKm: Number(radius) || 0,
        transportFee: Number(transportFee) || 0,
        bankName,
        bankAccountNumber,
        bankAccountName,
        photoUri,
        documentUris,
      });
      for (const service of services) {
        await saveService({
          id: createId('service'),
          partnerId: partner.id,
          name: service.name.trim(),
          category,
          description: service.name.trim(),
          price: Number(service.price),
          durationMinutes: Number(service.duration),
          modes: service.modes,
          photoUri: service.photoUri,
        });
      }
      const operatingDays = days.split(',').map((item) => item.trim()).filter(Boolean);
      await saveTherapist({
        id: createId('therapist'),
        partnerId: partner.id,
        name: ownerName,
        phone,
        specialization: 'Terapis Utama',
        latitude: Number(latitude),
        longitude: Number(longitude),
        availableDays: operatingDays.length > 0 ? operatingDays : ALL_DAYS,
        availableTimes: DEFAULT_THERAPIST_TIMES,
      });
      navigation.navigate('Login', {
        role: 'partner',
        notice: 'Pendaftaran mitra berhasil dikirim. Status: Menunggu Verifikasi.',
      });
    } catch (caught) {
      if (createdPartnerId) {
        await deletePartnerRegistration(createdPartnerId).catch(() => undefined);
      }
      if (createdOwnerUid) {
        await deleteCreatedAccount(createdOwnerUid).catch(() => undefined);
      }
      setError(caught instanceof Error ? caught.message : 'Pendaftaran gagal.');
    } finally {
      setBusy(false);
    }
  };

  const summaryRows: SummaryRow[] = [
    { label: 'Pemilik', value: ownerName },
    { label: 'Nomor HP', value: phone },
    { label: 'Email', value: email || '-' },
    { label: 'Alamat pemilik', value: ownerAddress },
    { label: 'Nama usaha', value: businessName },
    { label: 'Kategori', value: CATEGORY_LABELS[category] },
    { label: 'Alamat usaha', value: businessAddress },
    { label: 'Jam operasional', value: `${open} - ${close}` },
    { label: 'Jenis layanan', value: modes.map((mode) => MODE_LABELS[mode]).join(', ') },
    {
      label: 'Home Service',
      value: modes.includes('home') ? `${radius} km, transport ${Number(transportFee).toLocaleString('id-ID')}` : '-',
    },
    { label: 'Rekening', value: `${bankName} - ${bankAccountNumber}` },
    { label: 'Dokumen', value: photoUri && documentUris[0] ? 'Foto usaha dan KTP terunggah' : '-' },
    {
      label: 'Layanan',
      value: services.map((item) => `${item.name} (${Number(item.price).toLocaleString('id-ID')})`).join(', '),
    },
    { label: 'Terapis', value: `Otomatis: ${ownerName}` },
    { label: 'Status', value: 'Menunggu Verifikasi' },
  ];

  return (
    <AuthShell
      title="Daftar mitra usaha"
      subtitle="Lengkapi data usaha untuk diverifikasi tim RagaLega."
      eyebrow="Registrasi Mitra"
      stepper={<RegistrationStepper labels={STEPS} current={step} />}
      footer={<Button onPress={() => navigation.navigate('Login', { role: 'partner' })}>Sudah punya akun? Masuk</Button>}
    >
      {step === 1 ? (
        <SectionCard
          title="Data pemilik"
          subtitle="Data ini dipakai untuk verifikasi identitas dan komunikasi akun."
        >
          <Field label="Nama Pemilik" value={ownerName} onChangeText={setOwnerName} autoCapitalize="words" />
          <Field
            label="Nomor HP Aktif"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            maxLength={15}
          />
          <Field
            label="Email (opsional)"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <Field label="Alamat Pemilik" value={ownerAddress} onChangeText={setOwnerAddress} multiline numberOfLines={2} />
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
          />
          <Button mode="contained" onPress={confirmOtp} loading={busy} disabled={busy} style={styles.action}>
            Verifikasi OTP
          </Button>
          <Button onPress={send} disabled={busy}>
            Kirim Ulang Kode
          </Button>
          <Button onPress={() => setStep(1)}>Ubah Data Pemilik</Button>
        </SectionCard>
      ) : null}

      {step === 3 ? (
        <SectionCard title="Kata sandi" subtitle="Buat kata sandi kuat untuk akun mitra usaha.">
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
          <Button mode="contained" onPress={confirmPasswordStep} style={styles.action}>
            Lanjut ke Data Usaha
          </Button>
          <Button onPress={() => setStep(2)}>Kembali ke Verifikasi</Button>
        </SectionCard>
      ) : null}

      {step === 4 ? (
        <>
          <SectionCard title="Profil usaha" subtitle="Informasi ini ditampilkan kepada pelanggan.">
            <Field label="Nama Usaha" value={businessName} onChangeText={setBusinessName} />
            <ChoiceGroup label="Kategori" options={CATEGORY_OPTIONS} values={[category]} onChange={(values) => updateCategory(values[0] ?? 'spa')} />
            <Field
              label="Deskripsi Usaha"
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={3}
            />
            <Field label="Alamat Usaha" value={businessAddress} onChangeText={setBusinessAddress} multiline numberOfLines={2} />
            <Button onPress={() => applyLocationPreset(LOCATION_PRESETS[0])}>{LOCATION_PRESETS[0].label}</Button>
            <Button onPress={() => applyLocationPreset(LOCATION_PRESETS[1])}>{LOCATION_PRESETS[1].label}</Button>
            <Button onPress={useCurrentLocation}>Gunakan Lokasi Saat Ini</Button>
            <Field label="Latitude" value={latitude} onChangeText={setLatitude} keyboardType="numeric" />
            <Field label="Longitude" value={longitude} onChangeText={setLongitude} keyboardType="numeric" />
            <Field label="Jam Buka" value={open} onChangeText={setOpen} />
            <Field label="Jam Tutup" value={close} onChangeText={setClose} />
            <Field label="Hari Operasional" value={days} onChangeText={setDays} helper="Pisahkan setiap hari dengan koma." />
          </SectionCard>

          <SectionCard title="Layanan dan wilayah" subtitle="Tentukan cara layanan diberikan dan area Home Service.">
            <ChoiceGroup label="Jenis Layanan" options={MODE_OPTIONS} values={modes} onChange={setModes} multiple />
            <Field label="Radius Home Service (km)" value={radius} onChangeText={setRadius} keyboardType="numeric" />
            <Field label="Biaya Transportasi" value={transportFee} onChangeText={setTransportFee} keyboardType="numeric" />
          </SectionCard>

          <SectionCard title="Rekening dan dokumen" subtitle="Rekening ditampilkan pada ringkasan pembayaran pelanggan.">
            <Field label="Nama Bank" value={bankName} onChangeText={setBankName} />
            <Field label="Nomor Rekening" value={bankAccountNumber} onChangeText={setBankAccountNumber} keyboardType="numeric" />
            <Field label="Nama Pemilik Rekening" value={bankAccountName} onChangeText={setBankAccountName} />
            <PhotoPicker label="Foto Usaha" value={photoUri} onChange={setPhotoUri} />
            <PhotoPicker
              label="Foto KTP"
              value={documentUris[0]}
              onChange={(uri) => setDocumentUris([uri])}
            />
          </SectionCard>

          <Button mode="contained" onPress={goToServices} style={styles.action}>
            Lanjut ke Paket Layanan
          </Button>
          <Button onPress={() => setStep(3)}>Kembali ke Kata Sandi</Button>
        </>
      ) : null}

      {step === 5 ? (
        <SectionCard
          title="Paket layanan"
          subtitle="Paket contoh otomatis tersedia sesuai kategori usaha. Harga, durasi, foto, dan layanan dapat diubah."
        >
          {services.map((service, index) => (
            <ServiceFormItem
              key={index}
              value={service}
              onChange={(value) =>
                setServices((current) => current.map((item, i) => (i === index ? value : item)))
              }
              onRemove={() => setServices((current) => current.filter((_, i) => i !== index))}
            />
          ))}
          <Button
            onPress={() =>
              setServices((current) => [
                ...current,
                { name: '', price: '', duration: '60', modes: ['onsite', 'home'], photoUri: SAMPLE_SERVICE_PHOTO_URI },
              ])
            }
          >
            Tambah Layanan
          </Button>
          <Button onPress={() => setServices(buildPresetServices(category))}>
            Gunakan Paket Contoh
          </Button>
          <Text variant="bodySmall" style={styles.note}>
            Terapis utama dibuat otomatis dari nama dan nomor HP pemilik; tidak perlu mengisi data terapis manual.
          </Text>
          <Button mode="contained" onPress={goToReview} style={styles.action}>
            Periksa Kembali Data
          </Button>
          <Button onPress={() => setStep(4)}>Kembali ke Info Usaha</Button>
        </SectionCard>
      ) : null}

      {step === 6 ? (
        <>
          <RegistrationSummary title="Ringkasan pendaftaran" rows={summaryRows} />
          <Text variant="bodyMedium" style={styles.note}>
            Dengan mengirim pendaftaran, status akun menjadi Menunggu Verifikasi. Login mitra hanya aktif setelah data disetujui admin.
          </Text>
          <Button mode="contained" onPress={finish} loading={busy} disabled={busy} style={styles.action}>
            Kirim Pendaftaran
          </Button>
          <Button onPress={() => setStep(5)}>Perbaiki Data</Button>
        </>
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
  note: { color: tokens.color.textMuted, lineHeight: 18, marginBottom: tokens.space.md },
});
