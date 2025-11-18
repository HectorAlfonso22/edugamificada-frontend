import { IonCard, IonCardContent, IonButton, IonInput } from "@ionic/react";
import { useState } from "react";
import React from "react";


type Props = {
  prompt: string;
  type: 'mcq'|'fill';
  options?: string[];
  onAnswer: (answerText: string)=> void;
  loading?: boolean;
};

export default function QuizCard({ prompt, type, options=[], onAnswer, loading }: Props){
  const [answer, setAnswer] = useState("");

  return (
    <IonCard>
      <IonCardContent>
        <h2 style={{marginBottom:12}}>{prompt}</h2>

        {type === 'mcq' && options.map(opt =>
          <IonButton key={opt} expand="block" disabled={loading} onClick={()=> onAnswer(opt)}>
            {opt}
          </IonButton>
        )}

        {type === 'fill' && (
          <>
            <IonInput
              placeholder="Escribe tu respuesta"
              value={answer}
              onIonChange={(e)=> setAnswer(String(e.detail.value || ""))}
              disabled={loading}
            />
            <IonButton className="ion-margin-top" expand="block" disabled={loading || !answer.trim()}
              onClick={()=> onAnswer(answer)}>
              Responder
            </IonButton>
          </>
        )}
      </IonCardContent>
    </IonCard>
  );
}
