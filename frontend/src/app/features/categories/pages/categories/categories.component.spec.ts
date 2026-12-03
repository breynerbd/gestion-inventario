/// <reference types="jasmine" />

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CategoryService } from '../../services/category.service';
import { RoleAuthService } from '../../../../core/services/role-auth.service';
import { of, throwError } from 'rxjs';

import { CategoriesComponent } from './categories.component';
import {CategoryResponse} from '../../models/category-response';

describe('CategoriesComponent', () => {
  let component: CategoriesComponent;
  let fixture: ComponentFixture<CategoriesComponent>;
  let categoryServiceMock: jasmine.SpyObj<CategoryService>;
  let roleAuthServiceMock: jasmine.SpyObj<RoleAuthService>;

  beforeEach(async () => {
    categoryServiceMock = jasmine.createSpyObj<CategoryService>(
      'CategoryService',
      ['getCategories', 'createCategory', 'updateCategory', 'changeStatus']
    );

    roleAuthServiceMock = jasmine.createSpyObj<RoleAuthService>(
      'RoleAuthService',
      ['canAccess']
    );

    categoryServiceMock.getCategories.and.returnValue(of({
      content: [],
      totalElements: 0,
      totalPages: 0,
      size: 10,
      number: 0,
      first: true,
      last: true,
      empty: true
    }));

    roleAuthServiceMock.canAccess.and.returnValue(false);

    await TestBed.configureTestingModule({
      imports: [CategoriesComponent],
      providers: [
        { provide: CategoryService, useValue: categoryServiceMock },
        { provide: RoleAuthService, useValue: roleAuthServiceMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(CategoriesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('debe cargar la primera pagina y ocultar la creacion sin permisos', () => {
    expect(categoryServiceMock.getCategories).toHaveBeenCalledOnceWith(
      0,
      10,
      'categoryCode,asc'
    );

    expect(component.categories).toEqual([]);
    expect(component.totalPages).toBe(0);
    expect(component.totalElements).toBe(0);

    const element: HTMLElement = fixture.nativeElement;

    expect(element.textContent).toContain('No hay categorías registradas.');
    expect(element.querySelector('.new-category-button')).toBeNull();
  });

  it('debe alternar el orden por nombre y volver a la primera pagina', () => {
    categoryServiceMock.getCategories.calls.reset();
    component.currentPage = 2;

    component.sortBy('categoryName');

    expect(component.currentPage).toBe(0);
    expect(component.sortColumn).toBe('categoryName');
    expect(component.sortDirection).toBe('asc');
    expect(categoryServiceMock.getCategories).toHaveBeenCalledOnceWith(0,10,'categoryName,asc');

    component.sortBy('categoryName');

    expect(component.sortDirection).toBe('desc');
    expect(categoryServiceMock.getCategories).toHaveBeenCalledTimes(2);
    expect(categoryServiceMock.getCategories.calls.mostRecent().args)
      .toEqual([0, 10, 'categoryName,desc']);
  });

  it('debe cambiar de pagina conservando el orden seleccionado', () => {
    categoryServiceMock.getCategories.calls.reset();

    component.totalPages = 3;
    component.sortColumn = 'categoryName';
    component.sortDirection = 'desc';

    component.changePage(1);

    expect(component.currentPage).toBe(1);
    expect(categoryServiceMock.getCategories).toHaveBeenCalledOnceWith( 1, 10, 'categoryName,desc' );
  });

  it('debe mostrar en la tabla las categorias recibidas', () => {

    const category: CategoryResponse = {
      categoryId: 1,
      categoryCode: 'CAT001',
      categoryName: 'Lacteos',
      description: 'Productos derivados de la leche',
      status: 'ACTIVO',
      creationDate: '2026-11-27T08:00:00',
      modificationDate: '2026-11-27T08:00:00'
    };

    categoryServiceMock.getCategories.and.returnValue(of({
      content: [category],
      totalElements: 1,
      totalPages: 1,
      size: 10,
      number: 0,
      first: true,
      last: true,
      empty: false
    }));

    component.loadCategories();
    fixture.detectChanges();

    expect(component.categories).toEqual([category]);
    expect(component.totalElements).toBe(1);
    expect(component.totalPages).toBe(1);

    const element: HTMLElement = fixture.nativeElement;
    const rows = element.querySelectorAll('tbody tr');

    expect(rows.length).toBe(1);
    expect(rows[0].textContent).toContain('CAT001');
    expect(rows[0].textContent).toContain('Lacteos');
    expect(element.querySelector('.empty-categories')).toBeNull();
  });

  it('debe mostrar un mensaje si falla la carga de categorias', () => {
    categoryServiceMock.getCategories.calls.reset();

    categoryServiceMock.getCategories.and.returnValue(
      throwError(() => ({
        status: 500,
        error: { error: 'Error del servidor' }
      }))
    );

    spyOn(console, 'error');

    component.loadCategories();
    fixture.detectChanges();

    expect(categoryServiceMock.getCategories).toHaveBeenCalledTimes(1);
    expect(component.errorMessage).toBe('No se pudieron cargar las categorias');

    const element: HTMLElement = fixture.nativeElement;

    expect(element.textContent).toContain('No se pudieron cargar las categorias');

  });

  function makeCategory(changes: Partial<CategoryResponse> = {}): CategoryResponse {
    return {
      categoryId: 1,
      categoryCode: 'CAT001',
      categoryName: 'Lacteos',
      description: 'Productos derivados de la leche',
      status: 'ACTIVO',
      creationDate: '2026-11-27T08:00:00',
      modificationDate: '2026-11-27T08:00:00',
      ...changes
    };
  }

  it('debe permitir abrir el formulario cuando tenga permiso de crear', () => {
    roleAuthServiceMock.canAccess.and.callFake(
      operation => operation === 'CREAR_CATEGORIA'
    );

    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    const button = element.querySelector<HTMLButtonElement>('.new-category-button');

    expect(button).not.toBeNull();

    button?.click();

    expect(component.showForm).toBeTrue();
    expect(component.editingCategoryId).toBeNull();
  });

  ['', '   '].forEach(name => {
    it(`debe rechazar un nombre vacio: ${JSON.stringify(name)}`, () => {
      component.newCategory = {
        categoryName: name,
        description: 'Descripcion de prueba'
      };

      component.saveCategory();

      expect(component.errorMessageForm).toBe('El nombre de la categoría es obligatorio.');
      expect(categoryServiceMock.createCategory).not.toHaveBeenCalled();
      expect(categoryServiceMock.updateCategory).not.toHaveBeenCalled();
    });
  });

  it('debe crear la categoria limpiar el formulario y recargar', () => {
    const data = {
      categoryName: 'Lacteos',
      description: 'Productos derivados de la leche'
    };

    categoryServiceMock.createCategory.and.returnValue(
      of(makeCategory(data))
    );
    categoryServiceMock.getCategories.calls.reset();

    component.newCategory = { ...data };
    component.showForm = true;

    component.saveCategory();

    expect(categoryServiceMock.createCategory).toHaveBeenCalledOnceWith(data);
    expect(categoryServiceMock.updateCategory).not.toHaveBeenCalled();
    expect(component.showForm).toBeFalse();
    expect(component.newCategory).toEqual({
      categoryName: '',
      description: ''
    });
    expect(categoryServiceMock.getCategories).toHaveBeenCalledOnceWith(
      0, 10, 'categoryCode,asc'
    );
  });

  it('debe conservar los datos si el backend rechaza la creacion', () => {
    const data = {
      categoryName: 'Lacteos',
      description: 'Descripcion de prueba'
    };

    categoryServiceMock.createCategory.and.returnValue(
      throwError(() => ({
        status: 409,
        error: { error: 'La categoria ya existe' }
      }))
    );

    spyOn(console, 'error');
    categoryServiceMock.getCategories.calls.reset();

    component.newCategory = { ...data };
    component.showForm = true;

    component.saveCategory();

    expect(categoryServiceMock.createCategory).toHaveBeenCalledOnceWith(data);
    expect(component.errorMessageForm).toBe('La categoria ya existe');
    expect(component.showForm).toBeTrue();
    expect(component.newCategory).toEqual(data);
    expect(categoryServiceMock.getCategories).not.toHaveBeenCalled();
  });

  it('debe preparar la edicion aunque la descripcion sea nula', () => {
    const category = makeCategory({ description: null });
    component.errorMessage = 'Error anterior';

    component.editCategory(category);

    expect(component.editingCategoryId).toBe(category.categoryId);
    expect(component.showForm).toBeTrue();
    expect(component.errorMessage).toBe('');
    expect(component.newCategory).toEqual({
      categoryName: category.categoryName,
      description: ''
    });
    expect(categoryServiceMock.updateCategory).not.toHaveBeenCalled();
  });

  it('debe actualizar la categoria sin crear otra', () => {
    const data = {
      categoryName: 'Bebidas',
      description: 'Descripcion actualizada'
    };

    categoryServiceMock.updateCategory.and.returnValue(
      of(makeCategory(data))
    );
    categoryServiceMock.getCategories.calls.reset();

    component.editingCategoryId = 1;
    component.showForm = true;
    component.newCategory = { ...data };

    component.saveCategory();

    expect(categoryServiceMock.updateCategory).toHaveBeenCalledOnceWith(1, data);
    expect(categoryServiceMock.createCategory).not.toHaveBeenCalled();
    expect(component.showForm).toBeFalse();
    expect(component.editingCategoryId).toBeNull();
    expect(component.newCategory).toEqual({
      categoryName: '',
      description: ''
    });
    expect(categoryServiceMock.getCategories).toHaveBeenCalledOnceWith(
      0, 10, 'categoryCode,asc'
    );
  });

  it('debe conservar la edicion si falla la actualizacion', () => {
    const data = {
      categoryName: 'Bebidas',
      description: 'Descripcion actualizada'
    };

    categoryServiceMock.updateCategory.and.returnValue(
      throwError(() => ({
        status: 409,
        error: { error: 'El nombre ya existe' }
      }))
    );

    spyOn(console, 'error');
    categoryServiceMock.getCategories.calls.reset();

    component.editingCategoryId = 1;
    component.showForm = true;
    component.newCategory = { ...data };

    component.saveCategory();

    expect(categoryServiceMock.updateCategory).toHaveBeenCalledOnceWith(1, data);
    expect(component.errorMessageForm).toBe('El nombre ya existe');
    expect(component.showForm).toBeTrue();
    expect(component.editingCategoryId).toBe(1);
    expect(component.newCategory).toEqual(data);
    expect(categoryServiceMock.createCategory).not.toHaveBeenCalled();
    expect(categoryServiceMock.getCategories).not.toHaveBeenCalled();
  });

  [
    { current: 'ACTIVO', expected: 'INACTIVO' },
    { current: 'INACTIVO', expected: 'ACTIVO' }
  ].forEach(({ current, expected }) => {
    it(`debe cambiar la categoria de ${current} a ${expected}`, () => {
      const category = makeCategory({ status: current });

      categoryServiceMock.changeStatus.and.returnValue(of(makeCategory({ status: expected })));

      categoryServiceMock.getCategories.calls.reset();

      component.changeStatus(category);

      expect(categoryServiceMock.changeStatus).toHaveBeenCalledOnceWith(
        category.categoryId,
        { status: expected }
      );
      expect(component.errorMessage).toBe('');
      expect(categoryServiceMock.getCategories).toHaveBeenCalledOnceWith( 0, 10, 'categoryCode,asc' );
    });
  });

  it('debe mostrar el rechazo de inactivacion por productos asociados', () => {
    const category = makeCategory();
    const message = 'No se puede inactivar: tiene productos asociados';

    categoryServiceMock.changeStatus.and.returnValue(
      throwError(() => ({
        status: 409,
        error: { error: message }
      }))
    );

    spyOn(console, 'error');
    categoryServiceMock.getCategories.calls.reset();

    component.changeStatus(category);
    fixture.detectChanges();

    expect(categoryServiceMock.changeStatus).toHaveBeenCalledOnceWith(
      category.categoryId,
      { status: 'INACTIVO' }
    );
    expect(component.errorMessage).toBe(message);
    expect(categoryServiceMock.getCategories).not.toHaveBeenCalled();
    expect(category.status).toBe('ACTIVO');

    const element: HTMLElement = fixture.nativeElement;
    expect(element.textContent).toContain(message);
  });

  it('debe cancelar la edicion sin enviar cambios', () => {
    component.editingCategoryId = 1;
    component.showForm = true;
    component.errorMessage = 'Error anterior';
    component.errorMessageForm = 'Error del formulario';
    component.newCategory = {
      categoryName: 'Bebidas',
      description: 'Cambio sin guardar'
    };

    component.cancelForm();

    expect(component.showForm).toBeFalse();
    expect(component.editingCategoryId).toBeNull();
    expect(component.errorMessage).toBe('');
    expect(component.errorMessageForm).toBe('');
    expect(component.newCategory).toEqual({
      categoryName: '',
      description: ''
    });
    expect(categoryServiceMock.createCategory).not.toHaveBeenCalled();
    expect(categoryServiceMock.updateCategory).not.toHaveBeenCalled();
  });

});
