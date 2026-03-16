import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

const ASSET_TYPES = ['background', 'character', 'audio', 'music', 'effect'] as const;
type AssetType = typeof ASSET_TYPES[number];

// GET workspace assets
export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = (session.user as { id?: string })?.id;
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const workspace = await prisma.workspace.findUnique({
      where: { id: params.id },
      select: {
        ownerId: true,
        members: { where: { userId }, select: { id: true } },
      },
    });

    if (!workspace) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
    }

    const hasAccess = workspace.ownerId === userId || workspace.members.length > 0;
    if (!hasAccess) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const typeFilter = searchParams.get('type');
    const statusFilter = searchParams.get('status');

    const whereClause: Record<string, unknown> = { workspaceId: params.id };
    if (typeFilter && ASSET_TYPES.includes(typeFilter as AssetType)) {
      whereClause.type = typeFilter;
    }
    if (statusFilter) {
      whereClause.status = statusFilter;
    }

    const assets = await prisma.workspaceAsset.findMany({
      where: whereClause,
      include: {
        createdBy: { select: { id: true, name: true, profileImageUrl: true } },
        approvedBy: { select: { id: true, name: true } },
        versions: {
          orderBy: { version: 'desc' },
          take: 5,
          include: {
            createdBy: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: [{ type: 'asc' }, { updatedAt: 'desc' }],
    });

    // Group by type
    const groupedAssets = {
      background: assets.filter(a => a.type === 'background'),
      character: assets.filter(a => a.type === 'character'),
      audio: assets.filter(a => a.type === 'audio'),
      music: assets.filter(a => a.type === 'music'),
      effect: assets.filter(a => a.type === 'effect'),
    };

    return NextResponse.json({ assets, groupedAssets });
  } catch (err) {
    console.error('Error fetching assets:', err);
    return NextResponse.json({ error: 'Failed to fetch assets' }, { status: 500 });
  }
}

// POST create new asset
export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = (session.user as { id?: string })?.id;
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const workspace = await prisma.workspace.findUnique({
      where: { id: params.id },
      select: {
        ownerId: true,
        members: { where: { userId }, select: { role: true, permissions: true } },
      },
    });

    if (!workspace) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
    }

    const isOwner = workspace.ownerId === userId;
    const membership = workspace.members[0];

    if (!isOwner && !membership) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    const body = await request.json();
    const { type, name, description, fileUrl, cloudPath, metadata } = body;

    if (!type || !ASSET_TYPES.includes(type)) {
      return NextResponse.json({ error: 'Invalid asset type' }, { status: 400 });
    }

    if (!name) {
      return NextResponse.json({ error: 'Asset name is required' }, { status: 400 });
    }

    // Check permissions based on type and role
    const typePermissionMap: Record<string, string> = {
      background: 'edit_backgrounds',
      character: 'edit_characters',
      audio: 'edit_audio',
      music: 'edit_audio',
      effect: 'edit_audio',
    };

    const requiredPermission = typePermissionMap[type];
    if (!isOwner && membership && !membership.permissions.includes(requiredPermission)) {
      return NextResponse.json({ 
        error: `You don't have permission to create ${type} assets` 
      }, { status: 403 });
    }

    const asset = await prisma.workspaceAsset.create({
      data: {
        workspaceId: params.id,
        type,
        name,
        description: description || null,
        fileUrl: fileUrl || null,
        cloudPath: cloudPath || null,
        metadata: metadata ? JSON.stringify(metadata) : null,
        status: 'draft',
        createdById: userId,
        currentVersion: 1,
      },
      include: {
        createdBy: { select: { id: true, name: true } },
      },
    });

    // Create initial version if file is provided
    if (fileUrl) {
      await prisma.assetVersion.create({
        data: {
          assetId: asset.id,
          workspaceId: params.id,
          version: 1,
          fileUrl,
          cloudPath: cloudPath || null,
          changeNote: 'Initial version',
          createdById: userId,
        },
      });
    }

    return NextResponse.json({ asset }, { status: 201 });
  } catch (err) {
    console.error('Error creating asset:', err);
    return NextResponse.json({ error: 'Failed to create asset' }, { status: 500 });
  }
}

// PATCH update asset (new version, status change, approval)
export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = (session.user as { id?: string })?.id;
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { assetId, fileUrl, cloudPath, changeNote, status, action } = body;

    if (!assetId) {
      return NextResponse.json({ error: 'Asset ID is required' }, { status: 400 });
    }

    const asset = await prisma.workspaceAsset.findUnique({
      where: { id: assetId },
      include: {
        workspace: {
          select: {
            ownerId: true,
            members: { where: { userId }, select: { permissions: true } },
          },
        },
      },
    });

    if (!asset || asset.workspaceId !== params.id) {
      return NextResponse.json({ error: 'Asset not found' }, { status: 404 });
    }

    const isOwner = asset.workspace.ownerId === userId;
    const membership = asset.workspace.members[0];

    // Handle different actions
    if (action === 'upload_new_version' && fileUrl) {
      // Upload new version
      const newVersion = asset.currentVersion + 1;

      await prisma.assetVersion.create({
        data: {
          assetId: asset.id,
          workspaceId: params.id,
          version: newVersion,
          fileUrl,
          cloudPath: cloudPath || null,
          changeNote: changeNote || `Version ${newVersion}`,
          createdById: userId,
        },
      });

      const updated = await prisma.workspaceAsset.update({
        where: { id: assetId },
        data: {
          fileUrl,
          cloudPath: cloudPath || null,
          currentVersion: newVersion,
          status: 'pending_review',
        },
        include: {
          createdBy: { select: { id: true, name: true } },
          versions: { orderBy: { version: 'desc' }, take: 5 },
        },
      });

      return NextResponse.json({ asset: updated });
    }

    if (action === 'approve' && isOwner) {
      const updated = await prisma.workspaceAsset.update({
        where: { id: assetId },
        data: {
          status: 'approved',
          approvedById: userId,
        },
      });
      return NextResponse.json({ asset: updated });
    }

    if (action === 'reject' && isOwner) {
      const updated = await prisma.workspaceAsset.update({
        where: { id: assetId },
        data: { status: 'rejected' },
      });
      return NextResponse.json({ asset: updated });
    }

    // General update
    const updateData: Record<string, unknown> = {};
    if (status && ['draft', 'pending_review'].includes(status)) {
      updateData.status = status;
    }

    if (Object.keys(updateData).length > 0) {
      const updated = await prisma.workspaceAsset.update({
        where: { id: assetId },
        data: updateData,
      });
      return NextResponse.json({ asset: updated });
    }

    return NextResponse.json({ error: 'No valid action specified' }, { status: 400 });
  } catch (err) {
    console.error('Error updating asset:', err);
    return NextResponse.json({ error: 'Failed to update asset' }, { status: 500 });
  }
}

// DELETE asset
export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = (session.user as { id?: string })?.id;
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const assetId = searchParams.get('assetId');

    if (!assetId) {
      return NextResponse.json({ error: 'Asset ID is required' }, { status: 400 });
    }

    const asset = await prisma.workspaceAsset.findUnique({
      where: { id: assetId },
      include: {
        workspace: { select: { ownerId: true } },
      },
    });

    if (!asset || asset.workspaceId !== params.id) {
      return NextResponse.json({ error: 'Asset not found' }, { status: 404 });
    }

    // Only owner or creator can delete
    const canDelete = asset.workspace.ownerId === userId || asset.createdById === userId;
    if (!canDelete) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 });
    }

    await prisma.workspaceAsset.delete({ where: { id: assetId } });

    return NextResponse.json({ message: 'Asset deleted successfully' });
  } catch (err) {
    console.error('Error deleting asset:', err);
    return NextResponse.json({ error: 'Failed to delete asset' }, { status: 500 });
  }
}
