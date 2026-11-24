package com.inventorymanagement.backend.infrastructure.persistence.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import com.inventorymanagement.backend.domain.entity.RolePermission;

public interface RolePermissionRepository
        extends JpaRepository<RolePermission, RolePermission.RolePermissionId>, JpaSpecificationExecutor<RolePermission> {

    List<RolePermission> findByRoleRoleId(Long roleId);

    void deleteByRoleRoleId(Long roleId);
}