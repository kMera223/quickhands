import { useState } from 'react';

import { Button } from '@/components/quickhands/button';
import { Muted } from '@/components/quickhands/message';
import { ProfileDetails } from '@/components/quickhands/profile-details';
import { SectionTitle } from '@/components/quickhands/screen';
import { WalletForm } from '@/components/quickhands/wallet-form';

export default function WorkerProfile() {
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);

  return (
    <ProfileDetails role="Finding work">
      {editing ? (
        <>
          <SectionTitle>MoMo wallet</SectionTitle>
          <WalletForm
            saveLabel="Save wallet"
            onSaved={() => {
              setEditing(false);
              setSaved(true);
            }}
          />
        </>
      ) : (
        <>
          {saved && <Muted>Your MoMo wallet is saved.</Muted>}
          <Button label="Add or change MoMo wallet" onPress={() => setEditing(true)} />
        </>
      )}
    </ProfileDetails>
  );
}
