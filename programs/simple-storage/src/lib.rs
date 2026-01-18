use anchor_lang::prelude::*;

declare_id!("2qW8AtNRSN8U1rYJVGqDsvjDCwgV3whiLPKRWcSjnw44");

#[program]
pub mod simple_storage {
    use super::*;

    // Initialize the storage account
    pub fn initialize(ctx: Context<Initialize>, initial_value: u64) -> Result<()> {
        let storage_account = &mut ctx.accounts.storage_account;
        storage_account.value = initial_value;
        msg!("Storage initialized with value: {}", initial_value);
        Ok(())
    }

    // Increment function
    pub fn increment(ctx: Context<Update>) -> Result<()> {
        let storage_account = &mut ctx.accounts.storage_account;
        storage_account.value = storage_account.value.checked_add(1).unwrap();
        msg!("Value incremented to: {}", storage_account.value);
        Ok(())
    }

    // Decrement function
    pub fn decrement(ctx: Context<Update>) -> Result<()> {
        let storage_account = &mut ctx.accounts.storage_account;
        
        // Check if value is greater than 0 before decrementing
        require!(storage_account.value > 0, SimpleStorageError::CannotDecrementBelowZero);
        
        storage_account.value = storage_account.value.checked_sub(1).unwrap();
        msg!("Value decremented to: {}", storage_account.value);
        Ok(())
    }

    // Get current value
    pub fn get_value(ctx: Context<GetValue>) -> Result<u64> {
        let storage_account = &ctx.accounts.storage_account;
        msg!("Current value: {}", storage_account.value);
        Ok(storage_account.value)
    }
}

// Accounts required for initialization
#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(
        init,
        payer = user,
        space = 8 + 8,
        seeds = [b"storage", user.key().as_ref()],
        bump
    )]
    pub storage_account: Account<'info, StorageAccount>,
    
    #[account(mut)]
    pub user: Signer<'info>,
    
    pub system_program: Program<'info, System>,
}

// Accounts required for update operations
#[derive(Accounts)]
pub struct Update<'info> {
    #[account(
        mut,
        seeds = [b"storage", user.key().as_ref()],
        bump
    )]
    pub storage_account: Account<'info, StorageAccount>,
    
    pub user: Signer<'info>,
}

// Accounts required for reading
#[derive(Accounts)]
pub struct GetValue<'info> {
    #[account(
        seeds = [b"storage", user.key().as_ref()],
        bump
    )]
    pub storage_account: Account<'info, StorageAccount>,
    
    pub user: Signer<'info>,
}

// Storage account structure
#[account]
pub struct StorageAccount {
    pub value: u64,
}

// Custom errors
#[error_code]
pub enum SimpleStorageError {
    #[msg("Cannot decrement below zero")]
    CannotDecrementBelowZero,
}