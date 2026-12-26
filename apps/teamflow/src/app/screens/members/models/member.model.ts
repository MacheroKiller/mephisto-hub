import { User } from '../../../core/models/user.model';

export interface Member extends User {
  role: 'OWNER' | 'MEMBER';
}

export interface Workspace {
  id: number;
  name: string;
}
