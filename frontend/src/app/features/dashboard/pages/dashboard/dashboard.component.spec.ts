import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';

import { DashboardComponent } from './dashboard.component';
import { AuthService } from '../../../auth/services/auth.service';
import { RoleAuthService } from '../../../../core/services/role-auth.service';

describe('DashboardComponent', () => {
  let component: DashboardComponent;
  let fixture: ComponentFixture<DashboardComponent>;
  let authService: jasmine.SpyObj<AuthService>;
  let roleService: jasmine.SpyObj<RoleAuthService>;
  let router: Router;

  function createComponent(): void {
    fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  beforeEach(async () => {
    authService = jasmine.createSpyObj<AuthService>(
      'AuthService',
      [
        'getUsername',
        'getRoleName',
        'hasOperation',
        'loadOperations',
        'logout'
      ]
    );

    roleService = jasmine.createSpyObj<RoleAuthService>(
      'RoleAuthService',
      ['manageUsers', 'manageRoles', 'managePermissions']
    );

    authService.getUsername.and.returnValue('Marco');
    authService.getRoleName.and.returnValue('OPERADOR');
    authService.hasOperation.and.returnValue(false);
    authService.loadOperations.and.returnValue(of([]));

    roleService.manageUsers.and.returnValue(false);
    roleService.manageRoles.and.returnValue(false);
    roleService.managePermissions.and.returnValue(false);

    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authService },
        { provide: RoleAuthService, useValue: roleService }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
    createComponent();
  });

  afterEach(() => {
    fixture.destroy();
  });

  it('debe mostrar el usuario y su rol', () => {
    expect(component).toBeTruthy();
    expect(component.username).toBe('Marco');
    expect(component.roleName).toBe('OPERADOR');

    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('.user-details')?.textContent).toContain('Marco');
    expect(element.querySelector('.user-details')?.textContent).toContain('OPERADOR');
  });

  it('debe usar textos vacíos cuando no hay datos de sesión', () => {
    fixture.destroy();
    authService.getUsername.and.returnValue(null);
    authService.getRoleName.and.returnValue(null);

    createComponent();

    expect(component.username).toBe('');
    expect(component.roleName).toBe('');
  });

  it('debe ocultar las opciones del menú sin permisos', () => {
    expect(fixture.nativeElement.querySelectorAll('.menu a').length).toHaveSize(0);
  });

  [
    {
      operation: 'VER_REPORTES',
      label: 'Panel Principal',
      route: '/dashboard'
    },
    {
      operation: 'LISTAR_USUARIOS',
      label: 'Usuarios',
      route: '/dashboard/users'
    },
    {
      operation: 'LISTAR_ROLES',
      label: 'Roles',
      route: '/dashboard/roles'
    },
    {
      operation: 'LISTAR_PRODUCTOS',
      label: 'Productos',
      route: '/dashboard/products'
    },
    {
      operation: 'LISTAR_MOVIMIENTOS',
      label: 'Movimientos',
      route: '/dashboard/movements'
    },
    {
      operation: 'LISTAR_CATEGORIAS',
      label: 'Categorías',
      route: '/dashboard/categories'
    },
    {
      operation: 'LISTAR_PROVEEDORES',
      label: 'Proveedores',
      route: '/dashboard/suppliers'
    },
    {
      operation: 'ASIGNAR_PERMISOS',
      label: 'Roles-Permisos',
      route: '/dashboard/role-permissions'
    }
  ].forEach(({ operation, label, route }) => {
    it(`debe mostrar únicamente ${label} con su permiso`, () => {
      authService.hasOperation.and.callFake(
        requestedOperation => requestedOperation === operation
      );

      fixture.detectChanges();

      const links: NodeListOf<HTMLAnchorElement> =
        fixture.nativeElement.querySelectorAll('.menu a');

      expect(links.length).toHaveSize(1);
      expect(links[0].textContent?.trim()).toBe(label);
      expect(links[0].getAttribute('href')).toBe(route);
    });
  });

  it('debe mostrar Permisos y Bitácora cuando puede administrar permisos', () => {
    roleService.managePermissions.and.returnValue(true);
    fixture.detectChanges();

    const links: NodeListOf<HTMLAnchorElement> =
      fixture.nativeElement.querySelectorAll('.menu a');

    expect(links.length).toHaveSize(2);
    expect(links[0].textContent?.trim()).toBe('Permisos');
    expect(links[0].getAttribute('href')).toBe('/dashboard/permissions');
    expect(links[1].textContent?.trim()).toBe('Bitácora');
    expect(links[1].getAttribute('href')).toBe('/dashboard/binnacle');
  });

  it('debe abrir el menú desde el botón y permitir alternarlo', () => {
    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector('.menu-toggle');

    expect(component.isSidebarOpen).toBeFalse();
    expect(button.getAttribute('aria-expanded')).toBe('false');

    button.click();
    fixture.detectChanges();

    expect(component.isSidebarOpen).toBeTrue();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(
      fixture.nativeElement.querySelector('.sidebar').classList.contains('sidebar-open')
    ).toBeTrue();

    component.toggleSidebar();
    fixture.detectChanges();

    expect(component.isSidebarOpen).toBeFalse();
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });

  it('debe cerrar el menú al pulsar el fondo', () => {
    component.toggleSidebar();
    fixture.detectChanges();

    const overlay: HTMLButtonElement =
      fixture.nativeElement.querySelector('.sidebar-overlay');

    expect(overlay).not.toBeNull();

    overlay.click();
    fixture.detectChanges();

    expect(component.isSidebarOpen).toBeFalse();
    expect(fixture.nativeElement.querySelector('.sidebar-overlay')).toBeNull();
  });

  it('debe cerrar la sesión y navegar al login desde el botón', () => {
    const navigateSpy = spyOn(router, 'navigate').and.resolveTo(true);

    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector('.sidebar-foot button');

    button.click();

    expect(authService.logout).toHaveBeenCalledTimes(1);
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });

  it('debe actualizar los permisos cada 30 segundos', fakeAsync(() => {
    // Creamos el componente dentro del reloj simulado.
    fixture.destroy();
    authService.loadOperations.calls.reset();
    createComponent();

    tick(29_999);
    expect(authService.loadOperations).not.toHaveBeenCalled();

    tick(1);
    expect(authService.loadOperations).toHaveBeenCalledTimes(1);

    tick(30_000);
    expect(authService.loadOperations).toHaveBeenCalledTimes(2);

    fixture.destroy();
  }));

  it('debe evitar consultas simultáneas de actualización', fakeAsync(() => {
    fixture.destroy();

    const pending = new Subject<string[]>();

    authService.loadOperations.calls.reset();
    authService.loadOperations.and.returnValues(pending, of([]));
    createComponent();

    tick(30_000);
    expect(authService.loadOperations).toHaveBeenCalledTimes(1);

    // La primera solicitud sigue pendiente.
    tick(30_000);
    expect(authService.loadOperations).toHaveBeenCalledTimes(1);

    pending.next(['LISTAR_PRODUCTOS']);
    pending.complete();

    tick(30_000);
    expect(authService.loadOperations).toHaveBeenCalledTimes(2);

    fixture.destroy();
  }));

  it('debe continuar las actualizaciones después de un error', fakeAsync(() => {
    fixture.destroy();

    authService.loadOperations.calls.reset();
    authService.loadOperations.and.returnValues(
      throwError(() => new Error('Error de conexión')),
      of(['LISTAR_PRODUCTOS'])
    );

    createComponent();

    tick(30_000);
    expect(authService.loadOperations).toHaveBeenCalledTimes(1);

    tick(30_000);
    expect(authService.loadOperations).toHaveBeenCalledTimes(2);

    fixture.destroy();
  }));

  it('debe detener las actualizaciones al destruir el componente', fakeAsync(() => {
    fixture.destroy();
    authService.loadOperations.calls.reset();
    createComponent();

    tick(30_000);
    expect(authService.loadOperations).toHaveBeenCalledTimes(1);

    fixture.destroy();

    tick(90_000);
    expect(authService.loadOperations).toHaveBeenCalledTimes(1);
  }));
});
