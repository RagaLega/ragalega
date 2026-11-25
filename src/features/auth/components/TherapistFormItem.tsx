import { Button } from 'react-native-paper';
import { Field } from '../../../components/Field';
import { SectionCard } from './SectionCard';

export interface TherapistFormValue {
  name: string;
  phone: string;
  specialization: string;
  days: string;
  times: string;
}

interface Props {
  value: TherapistFormValue;
  onChange: (value: TherapistFormValue) => void;
  onRemove: () => void;
}

export function TherapistFormItem({ value, onChange, onRemove }: Props) {
  return (
    <SectionCard title="Terapis" subtitle="Data terapis dan jadwal ketersediaannya.">
      <Field label="Nama Terapis" value={value.name} onChangeText={(name) => onChange({ ...value, name })} />
      <Field
        label="Nomor HP Terapis"
        value={value.phone}
        onChangeText={(phone) => onChange({ ...value, phone })}
        keyboardType="phone-pad"
        maxLength={15}
      />
      <Field
        label="Spesialisasi"
        value={value.specialization}
        onChangeText={(specialization) => onChange({ ...value, specialization })}
        helper="Isi Umum jika tidak ada spesialisasi khusus."
      />
      <Field
        label="Hari Tersedia"
        value={value.days}
        onChangeText={(days) => onChange({ ...value, days })}
        helper="Pisahkan setiap hari dengan koma."
      />
      <Field
        label="Jam Tersedia"
        value={value.times}
        onChangeText={(times) => onChange({ ...value, times })}
        helper="Pisahkan setiap jam dengan koma."
      />
      <Button onPress={onRemove}>Hapus Terapis</Button>
    </SectionCard>
  );
}
