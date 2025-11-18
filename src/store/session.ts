import { create } from "zustand";

type Subject = 'matematica'|'castellano'|null;

type State = {
  studentId: string;
  subject: Subject;
  xp: number;
};
type Actions = {
  setSubject: (s: Subject)=> void;
  hydrate: ()=> void;
  addXP: (n:number)=> void;
};

export const useSession = create<State & Actions>((set)=>({
  studentId: "",
  subject: null,
  xp: 0,
  setSubject: (s)=> set({ subject: s }),
  hydrate: ()=>{
    let id = localStorage.getItem("student_id");
    if(!id){ id = crypto.randomUUID(); localStorage.setItem("student_id", id); }
    set({ studentId: id });
  },
  addXP: (n)=> set((st)=> ({ xp: st.xp + n })),
}));
