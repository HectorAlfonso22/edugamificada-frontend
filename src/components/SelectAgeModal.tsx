import React, { useEffect, useMemo, useState } from "react";
import {
  IonButton,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonModal,
  IonSelect,
  IonSelectOption,
  IonText,
  IonTitle,
  IonToolbar,
} from "@ionic/react";

type Props = {
  isOpen: boolean;
  loading?: boolean;
  error?: string | null;
  onSave: (age: number) => Promise<void> | void;
};

const SelectAgeModal: React.FC<Props> = ({ isOpen, loading = false, error, onSave }) => {
  const [age, setAge] = useState<number | undefined>(undefined);

  const ages = useMemo(() => Array.from({ length: 15 }, (_, i) => i + 5), []);

  useEffect(() => {
    if (!isOpen) {
      setAge(undefined);
    }
  }, [isOpen]);

  return (
    <IonModal isOpen={isOpen} backdropDismiss={false}>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Selecciona tu edad</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        <IonText>
          Necesitamos conocer tu edad para ajustar la dificultad de las actividades.
        </IonText>
        <IonItem style={{ marginTop: "1rem" }}>
          <IonLabel>Edad</IonLabel>
          <IonSelect
            value={age}
            placeholder="Selecciona tu edad"
            onIonChange={(e) => setAge(Number(e.detail.value))}
            interface="popover"
          >
            {ages.map((value) => (
              <IonSelectOption key={value} value={value}>
                {value} años
              </IonSelectOption>
            ))}
          </IonSelect>
        </IonItem>
        {error && (
          <IonText color="danger">
            <p>{error}</p>
          </IonText>
        )}

        <IonButton
          expand="block"
          style={{ marginTop: "1.5rem" }}
          disabled={typeof age !== "number" || loading}
          onClick={() => {
            if (typeof age === "number") {
              onSave(age);
            }
          }}
        >
          {loading ? "Guardando..." : "Guardar edad"}
        </IonButton>
      </IonContent>
    </IonModal>
  );
};

export default SelectAgeModal;
