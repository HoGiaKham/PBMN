import { IsString, Length } from "class-validator";

export class AddTaskNoteDto {
  @IsString()
  @Length(1, 5000)
  content: string; // Nội dung note
}

