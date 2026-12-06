export type ClassItem = {
  id: string;
  name: string;
  level: number;
}

export type StudentItem = {
  id: string;
  name: string;
  nisn: string;
  classId: string | null;
}

export type KenaikanKelasClientProps = {
  classes: ClassItem[];
  allStudents: StudentItem[];
}
