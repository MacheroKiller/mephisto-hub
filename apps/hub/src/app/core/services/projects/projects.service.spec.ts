import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { ProjectsService } from './projects.service';

const URL = `${environment.apiUrl}/projects`;
const TEAMFLOW = { id: 'teamflow', name: 'TeamFlow', order: 1 };
const HUB = { id: 'mephisto-hub', name: 'Mephisto Hub', order: 0 };

function setUp() {
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting()],
  });
  const service = TestBed.inject(ProjectsService);
  const backend = TestBed.inject(HttpTestingController);
  TestBed.tick();
  return { service, backend, settle: () => new Promise((r) => setTimeout(r)) };
}

describe('ProjectsService', () => {
  it('gives the projects in the order of the API', async () => {
    const { service, backend, settle } = setUp();
    expect(service.status()).toBe('loading');
    expect(service.projects()).toBeNull();

    backend.expectOne(URL).flush([TEAMFLOW, HUB]);
    await settle();
    expect(service.status()).toBe('ready');
    expect(service.projects()?.map(({ id }) => id)).toEqual([
      'mephisto-hub',
      'teamflow',
    ]);
  });

  it('finds a project by its name or its id, however it is written', async () => {
    const { service, backend, settle } = setUp();
    backend.expectOne(URL).flush([HUB]);
    await settle();
    expect(service.registryId('mephisto hub')).toBe('mephisto-hub');
    expect(service.registryId('Mephisto-Hub')).toBe('mephisto-hub');
    expect(service.registryId('Shiori')).toBeNull();
  });

  it('links to nothing after an error, until it loads again', async () => {
    const { service, backend, settle } = setUp();
    backend.expectOne(URL).flush(null, { status: 500, statusText: 'x' });
    await settle();
    expect(service.status()).toBe('error');
    expect(service.projects()).toBeNull();
    expect(service.registryId('TeamFlow')).toBeNull();

    service.reload();
    TestBed.tick();
    backend.expectOne(URL).flush([TEAMFLOW]);
    await settle();
    expect(service.registryId('TeamFlow')).toBe('teamflow');
  });
});
