import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface ActivityLogData {
  userId: string;
  taskId: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'ASSIGN' | 'UNASSIGN' | 'STATUS_CHANGE' | 'COMMENT_ADD';
  description: string;
  changes?: any;
  metadata?: any;
  ipAddress?: string;
  userAgent?: string;
}

export class ActivityLogger {
  static async logActivity(data: ActivityLogData): Promise<void> {
    try {
      await prisma.activityLog.create({
        data: {
          userId: data.userId,
          taskId: data.taskId,
          action: data.action,
          description: data.description,
          changes: data.changes || null,
          metadata: data.metadata || null,
          ipAddress: data.ipAddress || null,
          userAgent: data.userAgent || null
        }
      });
    } catch (error) {
      console.error('Failed to log activity:', error);
      // Don't throw error to avoid breaking the main operation
    }
  }

  static async logTaskCreation(
    userId: string,
    taskId: string,
    taskData: any,
    req?: any
  ): Promise<void> {
    await this.logActivity({
      userId,
      taskId,
      action: 'CREATE',
      description: `Created task for patient: ${taskData.patientName}`,
      changes: {
        created: taskData
      },
      metadata: {
        taskType: taskData.taskType?.name,
        assignedTo: taskData.assignedTo?.email,
        status: taskData.status?.name
      },
      ipAddress: req?.ip,
      userAgent: req?.get('User-Agent')
    });
  }

  static async logTaskUpdate(
    userId: string,
    taskId: string,
    oldData: any,
    newData: any,
    changes: any,
    req?: any
  ): Promise<void> {
    const changedFields = Object.keys(changes);
    const description = `Updated task: ${changedFields.join(', ')}`;

    await this.logActivity({
      userId,
      taskId,
      action: 'UPDATE',
      description,
      changes: {
        old: oldData,
        new: newData,
        changed: changes
      },
      metadata: {
        changedFields,
        patientName: newData.patientName
      },
      ipAddress: req?.ip,
      userAgent: req?.get('User-Agent')
    });
  }

  static async logTaskDeletion(
    userId: string,
    taskId: string,
    taskData: any,
    req?: any
  ): Promise<void> {
    await this.logActivity({
      userId,
      taskId,
      action: 'DELETE',
      description: `Deleted task for patient: ${taskData.patientName}`,
      changes: {
        deleted: taskData
      },
      metadata: {
        taskType: taskData.taskType?.name,
        status: taskData.status?.name
      },
      ipAddress: req?.ip,
      userAgent: req?.get('User-Agent')
    });
  }

  static async logTaskAssignment(
    userId: string,
    taskId: string,
    assignedToId: string,
    assignedToData: any,
    req?: any
  ): Promise<void> {
    await this.logActivity({
      userId,
      taskId,
      action: 'ASSIGN',
      description: `Assigned task to ${assignedToData.firstName} ${assignedToData.lastName}`,
      changes: {
        assignedToId,
        assignedTo: assignedToData
      },
      ipAddress: req?.ip,
      userAgent: req?.get('User-Agent')
    });
  }

  static async logTaskUnassignment(
    userId: string,
    taskId: string,
    previousAssigneeData: any,
    req?: any
  ): Promise<void> {
    await this.logActivity({
      userId,
      taskId,
      action: 'UNASSIGN',
      description: `Unassigned task from ${previousAssigneeData.firstName} ${previousAssigneeData.lastName}`,
      changes: {
        previousAssignee: previousAssigneeData
      },
      ipAddress: req?.ip,
      userAgent: req?.get('User-Agent')
    });
  }

  static async logStatusChange(
    userId: string,
    taskId: string,
    oldStatus: any,
    newStatus: any,
    req?: any
  ): Promise<void> {
    await this.logActivity({
      userId,
      taskId,
      action: 'STATUS_CHANGE',
      description: `Changed status from "${oldStatus.name}" to "${newStatus.name}"`,
      changes: {
        oldStatus,
        newStatus
      },
      ipAddress: req?.ip,
      userAgent: req?.get('User-Agent')
    });
  }

  static async logCommentAdd(
    userId: string,
    taskId: string,
    commentData: any,
    req?: any
  ): Promise<void> {
    await this.logActivity({
      userId,
      taskId,
      action: 'COMMENT_ADD',
      description: `Added comment to task`,
      changes: {
        comment: {
          id: commentData.id,
          description: commentData.description,
          fileUrl: commentData.fileUrl
        }
      },
      ipAddress: req?.ip,
      userAgent: req?.get('User-Agent')
    });
  }

  static async getTaskActivityLogs(
    taskId: string,
    page: number = 1,
    limit: number = 20
  ): Promise<any> {
    const skip = (page - 1) * limit;

    const [total, logs] = await Promise.all([
      prisma.activityLog.count({ where: { taskId } }),
      prisma.activityLog.findMany({
        where: { taskId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true
            }
          }
        }
      })
    ]);

    return {
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1
      }
    };
  }
} 