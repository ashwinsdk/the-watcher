// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title ReviewerCredential
 * @notice Stores cryptographic hashes of peer review credentials on-chain.
 * @dev Only stores hashes — no personal data. Content stays off-chain.
 */
contract ReviewerCredential {

    struct CredentialRecord {
        bytes32 contentHash;
        uint256 timestamp;
        string  publisherId;
        bool    isRevoked;
    }

    mapping(bytes32 => CredentialRecord) public credentials;
    mapping(address => bytes32[])        public reviewerCredentials;
    mapping(address => bool)             public authorizedPublishers;

    address public owner;

    event CredentialAnchored(
        bytes32 indexed credentialId,
        bytes32         contentHash,
        string          publisherId,
        uint256         timestamp
    );

    event CredentialRevoked(bytes32 indexed credentialId, string reason);

    modifier onlyOwner() {
        require(msg.sender == owner, "Caller is not owner");
        _;
    }

    modifier onlyPublisher() {
        require(authorizedPublishers[msg.sender], "Caller is not an authorized publisher");
        _;
    }

    constructor() {
        owner = msg.sender;
        authorizedPublishers[msg.sender] = true;
    }

    function addPublisher(address publisher) external onlyOwner {
        authorizedPublishers[publisher] = true;
    }

    function removePublisher(address publisher) external onlyOwner {
        authorizedPublishers[publisher] = false;
    }

    function anchorCredential(
        bytes32        credentialId,
        bytes32        contentHash,
        address        reviewerAddr,
        string calldata publisherId
    ) external onlyPublisher {
        require(credentials[credentialId].timestamp == 0, "Credential ID already exists");
        require(contentHash != bytes32(0), "Content hash cannot be zero");

        credentials[credentialId] = CredentialRecord({
            contentHash: contentHash,
            timestamp:   block.timestamp,
            publisherId: publisherId,
            isRevoked:   false
        });

        if (reviewerAddr != address(0)) {
            reviewerCredentials[reviewerAddr].push(credentialId);
        }

        emit CredentialAnchored(credentialId, contentHash, publisherId, block.timestamp);
    }

    function revokeCredential(
        bytes32 credentialId,
        string calldata reason
    ) external onlyPublisher {
        require(credentials[credentialId].timestamp != 0, "Credential does not exist");
        require(!credentials[credentialId].isRevoked,     "Already revoked");
        credentials[credentialId].isRevoked = true;
        emit CredentialRevoked(credentialId, reason);
    }

    function verifyCredential(
        bytes32 credentialId,
        bytes32 contentHash
    ) external view returns (
        bool    isValid,
        bool    isRevoked,
        uint256 timestamp
    ) {
        CredentialRecord memory r = credentials[credentialId];
        return (
            r.timestamp != 0 && r.contentHash == contentHash,
            r.isRevoked,
            r.timestamp
        );
    }

    function getReviewerCredentials(
        address reviewer
    ) external view returns (bytes32[] memory) {
        return reviewerCredentials[reviewer];
    }

    function getCredentialCount(
        address reviewer
    ) external view returns (uint256) {
        return reviewerCredentials[reviewer].length;
    }
}
