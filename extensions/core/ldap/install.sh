#!/usr/bin/env bash

set -e
export EXTENSION=ldap
# /etc/ldap/ldap.conf: points TLS_CACERT to the system CA bundle, needed for ldaps:// and StartTLS
export DEPENDENCIES="libldap-common"

../docker-install.sh
