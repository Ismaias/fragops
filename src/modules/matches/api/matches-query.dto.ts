import { IsIn, IsInt, IsOptional, IsPositive, IsString, Max, Min } from 'class-validator';

export class MatchesQueryDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @IsInt()
  @IsPositive()
  @Max(100)
  limit?: number;

  @IsOptional()
  @IsString()
  matchId?: string;

  @IsOptional()
  @IsIn(['valid', 'invalid'])
  status?: 'valid' | 'invalid';
}
