export type AnswerValue = string | string[] | Record<string, string>;
export type AnswersMap = Record<string, AnswerValue>;

export type VerifikasiTokenResult = {
  success: boolean;
  message: string;
  attemptId?: string;
}

export type ClientFormTokenProps = {
  examId: string;
  studentId: string;
  subjectName: string;
  examTypeName: string;
  /** Sesi masih berjalan: tidak perlu token lagi. */
  resume?: boolean;
}

export type OptionMC = {
  id: string;
  text: string;
}

export type OptionMatching = {
  left: string[];
  right: string[];
}

export type ClientQuestion = {
  id: string;
  type: QuestionType;
  text: string;
  score: number;
  options: unknown;
}

export type RuangUjianProps = {
  attemptId: string;
  examName: string;
  subjectName: string;
  questions: ClientQuestion[];
  endTime: Date;
  initialAnswers: AnswersMap;
  /** Nomor urut simpan terakhir yang sudah ada di server. */
  initialSeq?: number;
  serverTime: Date | string;
  /** Pilihan diacak: huruf A, B, C... mengikuti urutan tampil, bukan id opsi. */
  letterByPosition?: boolean;
}
