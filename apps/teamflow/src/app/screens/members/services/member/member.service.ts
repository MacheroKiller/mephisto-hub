import { HttpClient, httpResource } from '@angular/common/http';
import { computed, inject, Service } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { API } from '../../../../core/constants/api.constant';
import { Page } from '../../../../core/models/page.model';
import { ProjectService } from '../../../../core/services/project/project.service';
import { UserService } from '../../../../core/services/user/user.service';
import { Member, Workspace } from '../../models/member.model';

/** Who can open the workspace of the current project. */
@Service({ autoProvided: false })
export class MemberService {
  private readonly http = inject(HttpClient);
  private readonly projectService = inject(ProjectService);
  private readonly userService = inject(UserService);

  private readonly url = computed(() => {
    const id = this.projectService.current()?.workspaceId;
    return id && `${API}/workspaces/${id}`;
  });

  private readonly workspaceResource = httpResource<Workspace>(
    () => this.url() || undefined,
  );
  private readonly list = httpResource<Member[]>(
    () => {
      const url = this.url();
      return url ? `${url}/members?size=100` : undefined;
    },
    { parse: (page) => (page as Page<Member>).items },
  );

  readonly workspace = computed(() =>
    this.workspaceResource.hasValue()
      ? this.workspaceResource.value()
      : undefined,
  );
  /** Undefined while there is nothing to show. */
  readonly members = computed(() =>
    this.list.hasValue() ? this.list.value() : undefined,
  );

  private readonly myId = computed(() =>
    this.userService.me.hasValue() ? this.userService.me.value().id : null,
  );
  readonly me = computed(() =>
    this.members()?.find((m) => m.id === this.myId()),
  );
  readonly isOwner = computed(() => this.me()?.role === 'OWNER');
  /** Somebody has to stay in charge. */
  readonly isLastOwner = computed(
    () =>
      this.isOwner() &&
      this.members()?.filter((m) => m.role === 'OWNER').length === 1,
  );

  readonly state = computed(() => {
    const { projects, current } = this.projectService;
    if (projects.error() || this.list.error()) return 'error';
    if (projects.hasValue() && !current()) return 'no-project';
    return this.members() ? 'ready' : 'loading';
  });

  retry(): void {
    if (this.projectService.projects.error()) {
      this.projectService.projects.reload();
    } else {
      this.list.reload();
    }
  }

  add(username: string): Observable<Member> {
    return this.http
      .post<Member>(`${this.url()}/members`, { username })
      .pipe(tap((member) => this.update((members) => [...members, member])));
  }

  /** Also oneself: then its projects go away with it. */
  remove(memberId: number): Observable<void> {
    return this.http
      .delete<void>(`${this.url()}/members/${memberId}`)
      .pipe(
        tap(() =>
          this.update((members) => members.filter((m) => m.id !== memberId)),
        ),
      );
  }

  private update(change: (members: Member[]) => Member[]): void {
    const members = this.members();
    if (members) this.list.set(change(members));
  }
}
